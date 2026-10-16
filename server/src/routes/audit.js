const express = require('express');
const router = express.Router();
const db = require('../db/database');
const CryptoService = require('../services/cryptoService');

/**
 * GET /api/v1/audit
 * Returns the complete append-only audit ledger along with mathematical integrity validation
 */
router.get('/', (req, res) => {
  const chain = db.getAuditLedger();
  const isChainValid = CryptoService.verifyLedgerIntegrity(chain);

  return res.json({
    status: 'SUCCESS',
    blockCount: chain.length,
    isChainValid,
    ledger: chain
  });
});

module.exports = router;
