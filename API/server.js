const express = require('express');
const app = express();
require('dotenv').config();
const path = require('path');
const index = require('./routes/index');
const e621 = require('./routes/e621');
const admin = require('./routes/admin');
const u18 = require('./routes/u18');
const r34= require('./routes/rule34')
const session = require('express-session');

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));

// Session middleware (used for admin login)
const sessionSecret = process.env.SESSION_SECRET || 'dev-secret-change-this';
app.use(session({
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 } // 1 day
}));
// Set EJS as the view engine
app.set('view engine', 'ejs');
// Specify the directory where your EJS template files are located
app.set('views', path.join(__dirname, 'views'));

app.use('/r34',r34);
app.use('/', index);
app.use('/e621', e621);
app.use('/admin', admin);
app.use('/u18', u18);




const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});

