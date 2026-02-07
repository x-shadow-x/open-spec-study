## ADDED Requirements

### Requirement: MongoDB Connection
The Lambda function SHALL establish a connection to MongoDB using a connection string from environment variables.

#### Scenario: Successful connection
- **WHEN** Lambda function is invoked
- **THEN** system establishes a connection to MongoDB using MONGODB_URI environment variable

#### Scenario: Connection failure
- **WHEN** MongoDB connection fails
- **THEN** system logs error and throws exception to trigger Lambda retry

### Requirement: Pagination with Cursor
The Lambda function SHALL read candidates collection using cursor-based pagination with configurable page size.

#### Scenario: First page read
- **WHEN** Lambda is invoked without lastProcessedId parameter
- **THEN** system reads first 100 candidates sorted by _id ascending

#### Scenario: Resume from checkpoint
- **WHEN** Lambda is invoked with lastProcessedId parameter
- **THEN** system reads next 100 candidates where _id > lastProcessedId

#### Scenario: End of collection
- **WHEN** current page returns fewer records than page size
- **THEN** system completes processing without self-invocation

### Requirement: Field Projection
The Lambda function SHALL retrieve only _id and personalInformation fields from candidates collection.

#### Scenario: Field filtering
- **WHEN** querying MongoDB
- **THEN** system uses projection { _id: 1, personalInformation: 1 } to reduce data transfer

### Requirement: Rate Limiting
The Lambda function SHALL pause for 2 seconds between processing each page.

#### Scenario: Delay between pages
- **WHEN** a page is processed and written to S3
- **THEN** system waits 2 seconds before fetching next page

#### Scenario: No delay after last page
- **WHEN** processing the final page (fewer than 100 records)
- **THEN** system skips delay and proceeds to completion

### Requirement: Output to S3
The Lambda function SHALL write extracted personalInformation records to S3 in JSONL format.

#### Scenario: Output file creation
- **WHEN** Lambda invocation begins processing
- **THEN** system creates S3 file with name pattern: output-{ISO8601-timestamp}-{startId}.jsonl

#### Scenario: Streaming write
- **WHEN** processing each page of candidates
- **THEN** system appends each personalInformation object as a single JSON line to S3 file

#### Scenario: S3 write failure
- **WHEN** S3 write operation fails
- **THEN** system logs error and throws exception without updating checkpoint

### Requirement: State Persistence
The Lambda function SHALL track processing progress in DynamoDB to enable resumption.

#### Scenario: Update checkpoint after page
- **WHEN** a page is successfully processed and written to S3
- **THEN** system updates DynamoDB with lastProcessedId before delay

#### Scenario: Initial state
- **WHEN** no checkpoint exists in DynamoDB
- **THEN** system begins processing from first document in collection

#### Scenario: State read on invocation
- **WHEN** Lambda is invoked
- **THEN** system reads lastProcessedId from DynamoDB to determine starting point

### Requirement: Self-Invocation for Timeout Handling
The Lambda function SHALL invoke itself asynchronously when approaching timeout limit.

#### Scenario: Continue processing before timeout
- **WHEN** remaining execution time falls below 2 minutes
- **THEN** system invokes new Lambda instance with current lastProcessedId and exits gracefully

#### Scenario: Normal completion
- **WHEN** all candidates are processed within timeout
- **THEN** system completes without self-invocation and marks job as complete in DynamoDB

#### Scenario: Prevent concurrent execution
- **WHEN** attempting self-invocation
- **THEN** system checks DynamoDB for active execution flag before invoking

### Requirement: Environment Configuration
The Lambda function SHALL read configuration from environment variables.

#### Scenario: Required environment variables
- **WHEN** Lambda initializes
- **THEN** system reads MONGODB_URI, S3_BUCKET, DYNAMODB_TABLE, PAGE_SIZE (default 100), DELAY_MS (default 2000)

#### Scenario: Missing required configuration
- **WHEN** MONGODB_URI or S3_BUCKET environment variables are missing
- **THEN** system throws configuration error immediately

### Requirement: Error Handling and Logging
The Lambda function SHALL log progress and errors to CloudWatch.

#### Scenario: Progress logging
- **WHEN** processing each page
- **THEN** system logs: page number, record count, current lastProcessedId, remaining time

#### Scenario: Error logging with context
- **WHEN** any error occurs
- **THEN** system logs error with context: operation, lastProcessedId, page number, error details

#### Scenario: Completion logging
- **WHEN** processing completes (all records or timeout)
- **THEN** system logs: total records processed, total pages, execution duration, completion status
