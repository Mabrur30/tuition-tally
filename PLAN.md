# TuitionTally plan

## 1. Problem
Private tutors in Dhaka may track lessons, attendance, and fees in separate notes. They can lose track of payments, what they taught, or homework, and parents may dispute the amount due. Confirm these problems with local tutors (verify).

## 2. What exists today
- Paper notebook: easy to misplace, search, or update consistently (verify).
- Excel or Google Sheets: needs manual upkeep and may not capture lesson details clearly (verify).
- Messenger or WhatsApp notes: details can get buried in chats and be hard to total by month (verify).

## 3. My solution and name
TuitionTally is a simple web app for tutors to track students, attendance, lessons, homework, and fees.

Small build target: add students; record daily attendance with topic taught and homework; record payments; show each student's monthly amount due; include 20 fake demo students with a few lesson notes each. Not now: parent login, SMS, homework reminders, file uploads, or reports.

## 4. Development plan
Use React, Node.js, Express, and MongoDB. AI drafts the code for each task; I review it, run it, and check the result before moving on.
1. Set up the app and database.
2. Add student records and 20 fake demo students.
3. Add daily attendance, topic, and homework.
4. Record payments and calculate monthly dues.
5. Test the main flows, fix issues, and prepare deployment.

## 5. Deployment plan
Could run the React site and Node/Express API on a small web host, with MongoDB Atlas for data. Budget about US$0–25/month for a small early version (assumption; verify current provider prices and free-tier limits).

## 6. Sales plan
The paying customer is the private tutor. Try BDT 300 per month per tutor (price assumption; test willingness to pay). Reach tutors through personal referrals, local tutor groups, and brief demos; verify which channels work.
