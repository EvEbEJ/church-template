const info = require('../data/info.json');

function getInfo(req, res) {
  res.json(info);
}

module.exports = { getInfo };
