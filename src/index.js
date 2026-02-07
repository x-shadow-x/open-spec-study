import { MongoClient } from 'mongodb';

// ============================================
// CONFIGURATION - Manually update START_PAGE for resume
// ============================================
const START_PAGE = 0; // <-- Update this value to resume from a specific page
const PAGE_SIZE = 1; // Records per page
const MAX_PAGES = 1; // Maximum pages per invocation
const DELAY_MS = 2000; // Delay between pages (ms)

// MongoDB Connection
const MONGODB_URI = 'mongodb://readwriteuserfi:PU5eXSRibj6wkMoN@product-apse2-docdb4.cluster-ctj88eqysgtu.ap-southeast-2.docdb.amazonaws.com:27017/?retryWrites=false';

/**
 * Sleep utility function
 * @param {number} ms - Milliseconds to sleep
 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Read candidates with pagination from MongoDB
 * @param {Object} db - MongoDB database instance
 * @param {number} page - Page number (0-indexed)
 * @param {number} pageSize - Number of records per page
 * @returns {Promise<Array>} Array of candidate records
 */
const readCandidatesPage = async (db, page, pageSize) => {
  const skip = page * pageSize;
  const candidates = await db
    .collection('candidates')
    .find({})
    .project({ _id: 1, personalInformation: 1 })
    .skip(skip)
    .limit(pageSize)
    .toArray();

  return candidates;
};

/**
 * AWS Lambda Handler Function
 * Reads candidate personal information from MongoDB with pagination
 *
 * @param {Object} event - Lambda event object
 * @param {Object} context - Lambda context object
 * @returns {Object} Response object
 */
export const handler = async (event, context) => {
  const startTime = Date.now();
  const endPage = START_PAGE + MAX_PAGES;

  console.log('='.repeat(60));
  console.log(`Starting MongoDB pagination reader`);
  console.log(`Start Page: ${START_PAGE}, End Page: ${endPage - 1}`);
  console.log(`Page Size: ${PAGE_SIZE}, Max Pages: ${MAX_PAGES}`);
  console.log(`Delay between pages: ${DELAY_MS}ms`);
  console.log('='.repeat(60));

  const mongoUri = MONGODB_URI;

  let client;
  const results = {
    startPage: START_PAGE,
    endPage: null,
    totalRecords: 0,
    pagesProcessed: 0,
    pages: [],
  };

  try {
    // Connect to MongoDB
    console.log('Connecting to MongoDB...');
    client = new MongoClient(mongoUri);
    await client.connect();
    const db = client.db();
    console.log('Connected to MongoDB successfully');

    // Process pages
    for (let page = START_PAGE; page < endPage; page++) {
      console.log(`\n--- Processing Page ${page} ---`);

      const pageData = await readCandidatesPage(db, page, PAGE_SIZE);

      // Check if we've reached the end of data
      if (pageData.length === 0) {
        console.log(`Page ${page}: No more data. End of collection reached.`);
        break;
      }

      // Output page data as JSON array
      console.log(`Page ${page}: ${pageData.length} records`);
      console.log(`PAGE_DATA_START[${page}]`);
      console.log(JSON.stringify(pageData));
      console.log(`PAGE_DATA_END[${page}]`);

      results.pages.push({
        page,
        recordCount: pageData.length,
      });
      results.totalRecords += pageData.length;
      results.pagesProcessed++;
      results.endPage = page;

      // Delay before next page (skip delay on last page)
      if (page < endPage - 1 && pageData.length === PAGE_SIZE) {
        console.log(`Waiting ${DELAY_MS}ms before next page...`);
        await sleep(DELAY_MS);
      }

      // Stop if we got fewer records than page size (end of data)
      if (pageData.length < PAGE_SIZE) {
        console.log(`Page ${page}: Partial page received. End of collection.`);
        break;
      }
    }

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log('\n' + '='.repeat(60));
    console.log('EXECUTION SUMMARY');
    console.log('='.repeat(60));
    console.log(`Pages processed: ${results.pagesProcessed}`);
    console.log(`Total records: ${results.totalRecords}`);
    console.log(`Page range: ${results.startPage} - ${results.endPage}`);
    console.log(`Duration: ${duration}s`);
    console.log(`Next START_PAGE value: ${results.endPage + 1}`);
    console.log('='.repeat(60));

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Pagination completed successfully',
        summary: {
          startPage: results.startPage,
          endPage: results.endPage,
          pagesProcessed: results.pagesProcessed,
          totalRecords: results.totalRecords,
          nextStartPage: results.endPage + 1,
          durationSeconds: parseFloat(duration),
        },
      }),
    };
  } catch (error) {
    console.error('Error:', error);

    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Error during pagination',
        error: error.message,
        progress: {
          startPage: results.startPage,
          lastProcessedPage: results.endPage,
          pagesProcessed: results.pagesProcessed,
          totalRecords: results.totalRecords,
        },
      }),
    };
  } finally {
    // Close MongoDB connection
    if (client) {
      console.log('Closing MongoDB connection...');
      await client.close();
      console.log('MongoDB connection closed');
    }
  }
};
