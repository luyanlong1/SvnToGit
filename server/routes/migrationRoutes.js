const express = require('express');
const { 
  startMigration, 
  getMigrations, 
  getMigrationById, 
  deleteMigration 
} = require('../controllers/migrationController');

const router = express.Router();

router.route('/start').post(startMigration);

router.route('/')
  .get(getMigrations);

router.route('/:id')
  .get(getMigrationById)
  .delete(deleteMigration);

module.exports = router;