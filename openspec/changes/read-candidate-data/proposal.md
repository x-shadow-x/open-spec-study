## Why

Need to extract personal information from a large MongoDB candidates collection (~1M records) for data processing or migration purposes. The current data structure contains sensitive candidate information that needs to be read efficiently without overwhelming the database or Lambda execution limits.

## What Changes

- Create a new AWS Lambda function that reads MongoDB candidates collection
- Implement pagination to handle large dataset (100 records per page)
- Add rate limiting with 2-second delay between pages to avoid database overload
- Extract only `personalInformation` field (firstName, lastName, phoneNumber, email)
- Handle Lambda timeout constraints for long-running batch operations

## Capabilities

### New Capabilities
- `mongodb-pagination-reader`: Lambda function that connects to MongoDB and reads candidates collection with cursor-based pagination, field projection, and configurable delay between batches

### Modified Capabilities
<!-- No existing capabilities are being modified -->

## Impact

- New Lambda function deployment
- MongoDB connection required (connection string configuration)
- NPM dependencies: `mongodb` driver
- Lambda execution time: ~5.5 hours for 1M records (100 records/page × 2s delay)
- Lambda timeout configuration needs to handle long-running execution or implement resume capability
