const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const https = require('https');

async function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      if (response.statusCode !== 200) {
        file.close();
        fs.unlink(dest, () => {});
        reject(new Error(`Failed to download: ${response.statusCode}`));
        return;
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        const stats = fs.statSync(dest);
        if (stats.size === 0) {
          fs.unlink(dest, () => {});
          reject(new Error('File is empty after download'));
        } else {
          resolve();
        }
      });
    }).on('error', (err) => {
      file.close();
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
}

(async () => {
  const browser = await puppeteer.launch({ 
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36');

  // Set timeout to 2 minutes
  page.setDefaultTimeout(120000);

  const outputDir = path.join(__dirname, 'data');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir);
  }

  try {
    console.log('Navigating to the legal documents page...');
    await page.goto('https://phapluat.gov.vn/he-thong-van-ban-phap-luat', {
      waitUntil: 'networkidle2',
    });

    console.log('Page loaded. Starting crawling process...');

    let pageIndex = 0;
    const rowAmount = 100;
    let hasMore = true;
    const MAX_PAGES = 1000; // Adjust this as needed

    while (hasMore && pageIndex < MAX_PAGES) {
      console.log(`\n--- Fetching Page ${pageIndex + 1} ---`);

      // Use the internal API to get the list of documents
      const docsData = await page.evaluate(async (pIndex, rAmount) => {
        const response = await fetch('https://phapluat.gov.vn/api/legal-documents', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            keywords: "",
            isSearchExact: 0,
            issueDateFrom: "",
            issueDateTo: "",
            searchByDate: null,
            pageIndex: pIndex,
            rowAmount: rAmount,
            searchOptions: 1,
            sortBy: "issueDate",
            sortOrder: "desc",
            docGroupIds: [],
            fieldIds: [],
            effectStatusIds: [],
            signerIds: [],
            organIds: [],
            docTypeIds: [],
            provinceIds: [],
            wardIds: [],
            languageId: 1,
            qtdcListFilter: "all",
            qtdcListScope: "all"
          })
        });
        return response.json();
      }, pageIndex, rowAmount);

      const docs = docsData?.data?.docs || [];
      console.log(`Found ${docs.length} documents on this page.`);

      if (docs.length === 0) {
        hasMore = false;
        break;
      }

      for (let i = 0; i < docs.length; i++) {
        const doc = docs[i];
        const { docGUId, docName, docIdentity } = doc;
        process.stdout.write(`[${pageIndex * rowAmount + i + 1}] Processing: ${docIdentity || docName.substring(0, 50)}... `);

        try {
          // Get file information for this document
          const filesData = await page.evaluate(async (guid) => {
            const response = await fetch(`https://phapluat.gov.vn/api/legal-documents/files?docGUId=${guid}&parts=1,2,4`);
            return response.json();
          }, docGUId);

          const pdfFile = (filesData?.data || []).find(f => f.fileName.toLowerCase().endsWith('.pdf'));

          if (pdfFile && pdfFile.presignedUrl) {
            const fileName = `${docGUId}.pdf`;
            const filePath = path.join(outputDir, fileName);

            if (!fs.existsSync(filePath)) {
              await downloadFile(pdfFile.presignedUrl, filePath);
              process.stdout.write('Downloaded.\n');
            } else {
              process.stdout.write('Exists.\n');
            }
          } else {
            process.stdout.write('No PDF found.\n');
          }
        } catch (err) {
          process.stdout.write(`Error: ${err.message}\n`);
        }

        // Small delay to be polite
        await new Promise(resolve => setTimeout(resolve, 200));
      }

      pageIndex++;
    }

    console.log('\nCrawling completed.');

  } catch (error) {
    console.error('An error occurred during crawling:', error);
  } finally {
    await browser.close();
  }
})();

