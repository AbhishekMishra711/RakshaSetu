const crypto = require('crypto');
const config = require('../config');

class CryptoService {
  /**
   * Generates a deterministic SHA-256 Decentralized Identifier (DID)
   * Prevents raw government document IDs from appearing in plaintext.
   */
  static generateDID({ fullName, docType, docNumber, birthYear, bloodGroup }) {
    const rawString = [
      (fullName || '').trim().toLowerCase(),
      (docType || '').trim().toUpperCase(),
      (docNumber || '').trim(),
      (birthYear || '').toString().trim(),
      (bloodGroup || '').trim().toUpperCase(),
      config.SECURITY.HASH_SALT
    ].join('::');

    return crypto.createHash('sha256').update(rawString).digest('hex');
  }

  /**
   * Creates a digital HMAC-SHA256 signature for a verifiable pass payload
   */
  static signPayload(payload) {
    const serialized = typeof payload === 'string' ? payload : JSON.stringify(payload);
    return crypto
      .createHmac('sha256', config.SECURITY.SIGNATURE_SECRET)
      .update(serialized)
      .digest('hex');
  }

  /**
   * Verifies the authenticity of a signed payload
   */
  static verifySignature(payload, signature) {
    if (!signature || typeof signature !== 'string') return false;
    const expected = this.signPayload(payload);
    const bufSig = Buffer.from(signature, 'hex');
    const bufExp = Buffer.from(expected, 'hex');
    if (bufSig.length !== bufExp.length) {
      return false;
    }
    return crypto.timingSafeEqual(bufSig, bufExp);
  }

  /**
   * Appends an immutable block to the audit ledger
   */
  static createAuditBlock(lastBlock, { incidentId, actionType, eventData }) {
    const prevHash = lastBlock ? lastBlock.currentHash : '0000000000000000000000000000000000000000000000000000000000000000';
    const timestamp = new Date().toISOString();
    const dataHash = crypto.createHash('sha256').update(JSON.stringify(eventData || {})).digest('hex');

    const blockContent = `${prevHash}::${incidentId}::${actionType}::${dataHash}::${timestamp}`;
    const currentHash = crypto.createHash('sha256').update(blockContent).digest('hex');

    return {
      index: lastBlock ? lastBlock.index + 1 : 1,
      incidentId,
      actionType,
      eventData,
      prevHash,
      dataHash,
      currentHash,
      timestamp
    };
  }

  /**
   * Verifies that the entire audit ledger chain is un-tampered
   */
  static verifyLedgerIntegrity(chain) {
    if (!Array.isArray(chain) || chain.length === 0) return true;

    for (let i = 0; i < chain.length; i++) {
      const block = chain[i];
      const prevHash = i === 0 ? '0000000000000000000000000000000000000000000000000000000000000000' : chain[i - 1].currentHash;

      if (block.prevHash !== prevHash) {
        return false;
      }

      const calculatedDataHash = crypto.createHash('sha256').update(JSON.stringify(block.eventData || {})).digest('hex');
      if (block.dataHash !== calculatedDataHash) {
        return false;
      }

      const expectedBlockContent = `${prevHash}::${block.incidentId}::${block.actionType}::${block.dataHash}::${block.timestamp}`;
      const expectedHash = crypto.createHash('sha256').update(expectedBlockContent).digest('hex');
      if (block.currentHash !== expectedHash) {
        return false;
      }
    }

    return true;
  }
}

module.exports = CryptoService;
