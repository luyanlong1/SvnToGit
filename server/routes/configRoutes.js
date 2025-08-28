const express = require('express');
const { getConfig, saveConfig } = require('../controllers/configController');

const router = express.Router();

router.route('/')
  .get(getConfig)
  .post(saveConfig);

module.exports = router;