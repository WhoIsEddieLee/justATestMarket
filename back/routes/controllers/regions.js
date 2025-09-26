const pool = require("../../db");

const getRegions = (req, res) => {
  pool
    .query("SELECT * FROM regions")
    .then((regions) => res.status(200).json(regions));
};

module.exports = { getRegions };
