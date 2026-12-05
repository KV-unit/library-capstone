# Library Management System — User Guide

## 1. Introduction
The Library Management System supports library users and librarians in managing books, borrowing requests, reviews and study-space bookings.

## 2. Getting Started
1. Open the application in your browser.
2. Register an account or sign in with your existing credentials.
3. Use the navigation menu to access the available features.

## 3. Patron Guide

### Browse Books
1. Open the books/catalogue page.
2. Browse the available books.
3. Select a book to view its details.

### Borrow a Book
1. Sign in as a patron.
2. Open a book's details.
3. Submit a borrow request where the option is available.
4. Open **My Requests** to check its status.

### Book a Study Space
1. Open the booking page.
2. Select an available space and date.
3. Choose the start and end times.
4. Submit the booking.
5. Check your booking status.

### Reading List and Reviews
Use the reading-list feature to manage books you want to revisit. Where available, submit a review from the relevant book page.

## 4. Librarian Guide

### Manage Borrow Requests
1. Sign in using a librarian account.
2. Open the borrow-request administration page.
3. Review pending requests.
4. Approve or reject requests as appropriate.

### Manage Bookings
Open the booking administration page to review and manage study-space bookings.

### Manage the Catalogue
Use the available administration/API functionality to manage books and genres.

## 5. API Documentation
When the API is running locally, open:

`http://localhost:3000/docs`

Swagger provides an interactive view of the API endpoints.

## 6. Troubleshooting
- If login fails, confirm that you are using the correct account credentials.
- If the application cannot reach the API, confirm that the API server is running.
- If database operations fail, check the API environment configuration and database connection.
- Contact the project team if the issue persists.


## 7. Application Screenshots

The following screenshots illustrate the main application workflows.

### Account Creation

Users can create an account before accessing patron functionality.

![Account creation page](<screenshots/account creation page.png>)

### Reading List

Patrons can maintain a reading list of books they want to revisit.

![Reading list](<screenshots/reading list.png>)

### Study-Space Booking

Patrons can select a study space and submit a reservation.

![Space booking](<screenshots/space booking.png>)

### Librarian Dashboard

The librarian dashboard provides access to administrative functionality.

![Librarian dashboard](<screenshots/librarian dashboard.png>)

### Borrow Request Administration

Librarians can review and process borrowing requests.

![Admin approval dashboard](<screenshots/Admin approval dashboard.png>)
