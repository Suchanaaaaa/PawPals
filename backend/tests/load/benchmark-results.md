# PawPals Load Test Benchmark Results

**Tool:** Artillery 2.0.34  
**Target:** Local backend (http://localhost:5000)  
**Environment:** Windows, Node.js v24.18.0

## 1. Pet Listing API

- Endpoint: GET /api/pets
- Test type: Moderate load
- Duration: 30 seconds
- Total HTTP requests: 105
- Successful HTTP responses: 105 (HTTP 200)
- Failed virtual users: 0
- Throughput: 4 requests/second
- Average response time: 253.2 ms
- Median response time: 198.4 ms
- p95 response time: 727.9 ms
- p99 response time: 854.2 ms
- Maximum response time: 994 ms
- Downloaded data: 3,997,350 bytes

## 2. Adoption API Scenario

- Scenario: Login and get my adoption requests
- Endpoints:
  - POST /api/auth/login
  - GET /api/adoptions/my-requests
- Test type: Moderate load
- Duration: 30 seconds
- Total HTTP requests: 210
- Successful HTTP responses: 210 (HTTP 200)
- Failed virtual users: 0
- Throughput: 5 requests/second
- Average response time: 220.6 ms
- Median response time: 202.4 ms
- p95 response time: 528.6 ms
- p99 response time: 727.9 ms
- Maximum response time: 889 ms
- Downloaded data: 16,275 bytes

**Important:** Adoption scenario response-time metrics combine login and adoption request-list requests. They do not represent the adoption endpoint alone.

## 3. Conclusion

Both moderate-load tests completed successfully with zero failed virtual users and all recorded HTTP responses returning status 200.

The Pet Listing API recorded a p95 response time of 727.9 ms, while the combined Adoption API scenario recorded a p95 response time of 528.6 ms.

These results represent a local development environment and should not be treated as production performance guarantees.
