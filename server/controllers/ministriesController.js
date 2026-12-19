const ministries = require('../data/ministries.json');

function getMinistries(req, res) {
  res.json(ministries);
}

module.exports = { getMinistries };
