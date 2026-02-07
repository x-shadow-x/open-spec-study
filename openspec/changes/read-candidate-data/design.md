## Context

We need to extract personal information from a MongoDB candidates collection containing ~1M records. The Lambda function is a standalone function with minimal permissions - no S3 access, no self-invocation capability, and no external state storage.

Current state:
- MongoDB candidates collection with nested document structure
- Need to extract only `personalInformation` field
- Lambda is a standalone function with limited permissions

## Goals / Non-Goals

**Goals:**
- Read candidate personal information from MongoDB with pagination
- Implement rate limiting (2s delay between pages, 100 records/page)
- Support manual batch execution (50 pages per invocation)
- Enable manual resume via hardcoded start page configuration

**Non-Goals:**
- Data transformation or validation (read-only operation)
- Automatic continuous execution until completion
- External state persistence (S3, DynamoDB)
- Self-invocation or Lambda chaining
- Writing data back to MongoDB

## Decisions

### 1. Manual Pagination with Hardcoded Start Page

**Decision:** Use skip/limit pagination with a hardcoded `START_PAGE` constant for manual resume capability

**Rationale:**
- Lambda has no permission for external state storage
- Manual trigger allows operator control over execution timing
- Hardcoded start page enables manual checkpoint/resume
- Each invocation processes exactly 50 pages (5,000 records) then completes

**Usage pattern:**
1. First run: `START_PAGE = 0`, processes pages 0-49
2. Manually update code: `START_PAGE = 50`, processes pages 50-99
3. Repeat until all data processed (~200 invocations for 1M records)

**Alternatives considered:**
- Cursor-based pagination with state persistence: Requires external storage permissions
- Self-invocation chain: Requires Lambda invoke permissions

### 2. MongoDB Connection Management

**Decision:** Reuse connection across all 50 pages within single Lambda invocation

**Rationale:**
- Connection pooling reduces overhead between pages
- Lambda container reuse may allow connection reuse across invocations
- Connection closes naturally when Lambda completes

### 3. Output Format

**Decision:** Output each page as a JSON array directly to Lambda response/logs

**Rationale:**
- No S3 access available
- Each page (100 records) outputs as a separate JSON array
- Operator can capture output from CloudWatch logs or Lambda response
- JSON array format is easy to parse and process

**Output structure:**
```
Page 0: [{ _id: "...", personalInformation: {...} }, ...]
Page 1: [{ _id: "...", personalInformation: {...} }, ...]
...
Page 49: [{ _id: "...", personalInformation: {...} }, ...]
```

### 4. Field Projection

**Decision:** Use MongoDB projection `{ personalInformation: 1, _id: 1 }`

**Rationale:**
- Reduces network transfer and memory usage
- `_id` included for reference and debugging
- Improves query performance by fetching only needed fields

### 5. Pagination Strategy

**Decision:** Use skip/limit pagination instead of cursor-based

**Rationale:**
- Skip/limit works with hardcoded page numbers
- No state persistence required between invocations
- Trade-off: Performance degrades at high page numbers, but acceptable for manual batch operation

**Parameters:**
- `PAGE_SIZE = 100` (records per page)
- `MAX_PAGES = 50` (pages per invocation)
- `DELAY_MS = 2000` (delay between pages)
- `START_PAGE = 0` (hardcoded, manually updated for resume)

## Risks / Trade-offs

**[Risk]** Skip/limit performance degrades at high offsets
→ **Trade-off:** Accepted for simplicity; later pages will be slower but still functional

**[Risk]** Manual page tracking may lead to errors (skip pages, duplicate pages)
→ **Mitigation:** Log clear start/end page numbers; operator must track progress manually

**[Risk]** Output in logs may be truncated for large datasets
→ **Mitigation:** Each page outputs separately; 100 records per page should fit within log limits

**[Risk]** 2-second delay increases execution time
→ **Trade-off:** Accepted to prevent database overload; 50 pages ≈ 100 seconds minimum

**[Trade-off]** Manual operation requires ~200 invocations for 1M records
→ **Accepted:** Necessary given Lambda permission constraints

## Migration Plan

**Deployment:**
1. Deploy Lambda function with IAM permissions for MongoDB access only
2. Configure environment variables: MongoDB URI
3. Set initial `START_PAGE = 0` in code

**Operation:**
1. Trigger Lambda manually
2. Capture output (50 pages of JSON arrays)
3. Update `START_PAGE` to next batch (e.g., 50, 100, 150...)
4. Repeat until all records processed
5. Track progress: `current_page / total_pages` (total ≈ 10,000 pages for 1M records)

**Rollback:**
- Delete Lambda function
- No external state to clean up

**Monitoring:**
- CloudWatch logs for output and progress tracking
- CloudWatch metrics for Lambda duration and errors
- Log format includes page numbers for verification
