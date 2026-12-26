# PawPals - Hardware and Software Requirements

## 1. Project Overview
PawPals is a MERN-stack pet adoption platform. It provides a web interface for browsing pets and managing adoption-related activities.

## 2. Hardware Requirements

| Component | Minimum Requirement | Recommended Requirement |
|---|---|---|
| Processor | Dual-core 2 GHz | Quad-core 2.5 GHz or better |
| RAM | 4 GB | 8 GB or more |
| Storage | 2 GB free space | 5 GB or more free space |
| Display | 1366 x 768 | Full HD (1920 x 1080) |
| Internet | Stable internet connection | Broadband connection |

Note: These are estimated development requirements, not measured hardware specifications.

## 3. Software Requirements

| Software | Version / Requirement | Purpose |
|---|---|---|
| Operating System | Windows 10/11, macOS, or Linux | Development environment |
| Node.js | v24.18.0 (used during testing) | JavaScript runtime |
| npm | v11.16.0 (used during testing) | Package management |
| React | 19.2.8 | Frontend UI |
| React Router DOM | 7.18.2 | Frontend routing |
| React Scripts | 5.0.1 | Frontend development and build |
| Express.js | 5.2.1 | Backend API |
| MongoDB | MongoDB Atlas or local MongoDB | Database |
| Mongoose | 9.9.4 | MongoDB object modeling |
| Visual Studio Code | Recent version | Code editor |
| Google Chrome / Chromium | Recent version | Browser and automated testing |
| Git | Recent version | Version control |

## 4. Development and Testing Tools

| Tool | Version | Purpose |
|---|---|---|
| Playwright | 1.66.1 | Responsive browser testing |
| Lighthouse | 13.9.1 | Performance, accessibility, best practices, and SEO auditing |
| Jest | 30.5.2 | Backend automated testing |
| Supertest | 7.3.2 | Backend API testing |
| Artillery | 2.0.34 | API load testing |

## 5. Responsive Testing Viewports

| Device Category | Viewport Width | Viewport Height |
|---|---:|---:|
| Mobile | 375 px | 667 px |
| Tablet | 768 px | 1024 px |
| Desktop | 1366 px | 768 px |

## 6. Lighthouse Audit Results

The following scores were collected from a local development server:

| Category | Score |
|---|---:|
| Performance | 68 |
| Accessibility | 93 |
| Best Practices | 96 |
| SEO | 100 |

Note: Lighthouse scores were measured on the local development build. Production deployment scores may differ.

## 7. Playwright Test Results

- Total responsive tests: 3
- Passed: 3
- Failed: 0
- Tested viewports: Mobile, Tablet, and Desktop
- Checked homepage content, pet card visibility, View Details link, and horizontal overflow.

## 8. Conclusion

The PawPals frontend was tested at mobile, tablet, and desktop viewport sizes using Playwright. Lighthouse was also used to evaluate the local development build across four audit categories.
