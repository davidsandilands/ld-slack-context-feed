const crypto = require('crypto');

function slug(name) {
  return crypto.createHash('sha1').update(name.toLowerCase().trim()).digest('hex').slice(0, 8);
}

function lookup(name) {
  const s = slug(name);
  return {
    user: {
      kind: 'user',
      key: `cust-${s}`,
      name: `${name} (customer)`,
    },
    org: {
      kind: 'organization',
      key: `org-${s}`,
      name,
    },
  };
}

module.exports = { lookup };
