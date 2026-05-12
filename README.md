# Vietnam Law Document Crawler

A robust Puppeteer-based crawler designed to download legal document PDFs from [phapluat.gov.vn](https://phapluat.gov.vn/he-thong-van-ban-phap-luat).

## Features

- **Robust API Extraction:** Interacts directly with the website's internal APIs to ensure reliable data retrieval, bypassing fragile DOM selectors.
- **Automated PDF Downloads:** Automatically identifies and downloads the PDF version of each legal document using presigned S3 URLs.
- **Pagination Support:** Automatically crawls through multiple pages of results.
- **Duplicate Prevention:** Skips files that have already been downloaded.
- **Error Handling:** Includes basic validation for file size and download status.

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- npm (comes with Node.js)

## Installation

1. Clone or download this repository.
2. Navigate to the project directory:
   ```bash
   cd crawling
   ```
3. Install dependencies:
   ```bash
   npm install
   ```

## Usage

To start the crawling process, run:

```bash
node index.js
```

The crawler will:
1. Navigate to the legal documents page.
2. Fetch document lists page by page (100 documents per page).
3. Identify documents with available PDFs.
4. Download PDFs into the `data/` directory.

## Configuration

You can modify the following variables in `index.js` to suit your needs:

- `MAX_PAGES`: The maximum number of pages to crawl (default is 1000).
- `rowAmount`: Number of documents to fetch per API call (default is 100).
- `setTimeout(resolve, 200)`: Adjust the delay between processing documents to avoid rate limiting.

## Project Structure

- `index.js`: The main crawler script.
- `data/`: Directory where downloaded PDFs are stored.
- `package.json`: Project dependencies and metadata.

## Disclaimer

This tool is for educational purposes. Please ensure you comply with the website's terms of service and robots.txt when crawling government websites. Be mindful of the server load and use appropriate delays between requests.
