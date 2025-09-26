// const mysql = require("mysql");

// const connection = mysql.createConnection({
//   host: "127.0.0.1",
//   user: "root",
//   database: "ofm",
//   password: "Antosh@1998",
// });

// connection.connect((error) => {
//   if (error) console.log(error);
//   else {
//     console.log("OK");
//   }
// });

// module.exports = connection;

const Pool = require("pg").Pool;
const pool = new Pool({
  user: "postgres",
  password: "Antoshk@12031998",
  host: "localhost",
  port: 5432,
  database: "ofm",
});

pool.connect((error) => {
  if (error) console.log(error);
  else {
    console.log("OK");
  }
});

module.exports = pool;