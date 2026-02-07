## 1. Project Setup

- [ ] 1.1 Create Lambda project structure with handler file
- [ ] 1.2 Initialize package.json with Node.js configuration
- [ ] 1.3 Add mongodb driver dependency
- [ ] 1.4 Add aws-sdk dependency for S3 and DynamoDB
- [ ] 1.5 Create .env.example with required environment variables

## 2. MongoDB Connection and Query

- [ ] 2.1 Implement MongoDB connection function with connection string from env
- [ ] 2.2 Implement connection reuse logic across Lambda container invocations
- [ ] 2.3 Create query function with cursor-based pagination using _id
- [ ] 2.4 Add field projection to retrieve only _id and personalInformation
- [ ] 2.5 Implement query with sort by _id ascending
- [ ] 2.6 Add connection error handling and logging

## 3. State Management with DynamoDB

- [ ] 3.1 Create DynamoDB client initialization
- [ ] 3.2 Implement function to read lastProcessedId from DynamoDB
- [ ] 3.3 Implement function to write lastProcessedId checkpoint to DynamoDB
- [ ] 3.4 Add execution state tracking (active/complete) in DynamoDB
- [ ] 3.5 Implement atomic check-and-set for preventing concurrent execution
- [ ] 3.6 Handle DynamoDB read/write errors

## 4. S3 Output Writer

- [ ] 4.1 Create S3 client initialization
- [ ] 4.2 Implement S3 file naming with timestamp and startId pattern
- [ ] 4.3 Create JSONL streaming writer for personalInformation records
- [ ] 4.4 Implement batch append to S3 (collect page records, write as single operation)
- [ ] 4.5 Add S3 write error handling and retry logic

## 5. Pagination and Rate Limiting

- [ ] 5.1 Implement page processing loop with configurable page size
- [ ] 5.2 Add 2-second delay between pages using setTimeout/Promise
- [ ] 5.3 Skip delay on final page detection (count < page size)
- [ ] 5.4 Track page number and record count for logging

## 6. Timeout Handling and Self-Invocation

- [ ] 6.1 Implement remaining execution time check using context.getRemainingTimeInMillis()
- [ ] 6.2 Create self-invocation trigger when time < 2 minutes
- [ ] 6.3 Pass lastProcessedId as event parameter to next invocation
- [ ] 6.4 Implement graceful exit after self-invocation
- [ ] 6.5 Add completion detection (no more records) without self-invocation
- [ ] 6.6 Update DynamoDB state to mark job complete on final page

## 7. Lambda Handler Implementation

- [ ] 7.1 Create main Lambda handler function
- [ ] 7.2 Read and validate environment variables (MONGODB_URI, S3_BUCKET, etc.)
- [ ] 7.3 Read lastProcessedId from event parameter or DynamoDB
- [ ] 7.4 Initialize MongoDB connection, S3 client, DynamoDB client
- [ ] 7.5 Implement main processing loop coordinating pagination, S3 write, state updates
- [ ] 7.6 Add timeout monitoring and self-invocation logic
- [ ] 7.7 Implement proper cleanup and connection closing

## 8. Error Handling and Logging

- [ ] 8.1 Add CloudWatch logging for Lambda initialization
- [ ] 8.2 Log progress after each page (page number, records, lastProcessedId, remaining time)
- [ ] 8.3 Log errors with full context (operation, state, error details)
- [ ] 8.4 Log completion status with summary metrics
- [ ] 8.5 Add error propagation for Lambda retry mechanism

## 9. Configuration and Deployment

- [ ] 9.1 Create Lambda deployment package configuration
- [ ] 9.2 Define IAM role with permissions for MongoDB, S3, DynamoDB, Lambda invocation
- [ ] 9.3 Configure Lambda timeout (15 minutes), memory, and environment variables
- [ ] 9.4 Create DynamoDB table with appropriate schema for state tracking
- [ ] 9.5 Create S3 bucket for output files

## 10. Testing and Validation

- [ ] 10.1 Test with small dataset (< 100 records, single page)
- [ ] 10.2 Test pagination with multiple pages without timeout
- [ ] 10.3 Test self-invocation and resume from checkpoint
- [ ] 10.4 Verify S3 output files contain correct JSONL format
- [ ] 10.5 Verify DynamoDB state updates correctly
- [ ] 10.6 Test error scenarios (MongoDB connection failure, S3 write failure)
- [ ] 10.7 Validate 2-second delay between pages
- [ ] 10.8 Test concurrent execution prevention
