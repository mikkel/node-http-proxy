/*
 * index.js: Top level include for node-http-proxy helpers
 *
 * (C) 2010 Nodejitsu Inc.
 * MIT LICENCE
 *
 */

var fs = require('fs'),
    path = require('path');

var testCredentials;

//
// Generate a disposable, self-signed localhost certificate for the TLS examples and tests.
//
Object.defineProperty(exports, 'https', {
  get: function () {
    if (!testCredentials) {
      var directory = fs.mkdtempSync(path.join(require('os').tmpdir(), 'node-http-proxy-test-'));
      var key = path.join(directory, 'key.pem');
      var cert = path.join(directory, 'cert.pem');
      try {
        require('child_process').execFileSync('openssl', [
          'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1',
          '-subj', '/CN=localhost', '-addext',
          'subjectAltName=IP:127.0.0.1,DNS:localhost,' +
            ['unknown.com','foo.com','bar.com','baz.com','dynamic.com','pizza.com','test.com',
             'blah.com','bleh.com','icanhaz.com','latency.com'].map(function (name) {
              return 'DNS:' + name;
            }).join(','),
          '-keyout', key, '-out', cert
        ], { stdio: 'ignore' });
        testCredentials = {key: fs.readFileSync(key), cert: fs.readFileSync(cert)};
        var tls = require('tls');
        if (tls.setDefaultCACertificates) {
          tls.setDefaultCACertificates(tls.getCACertificates('default').concat(testCredentials.cert.toString()));
        }
      } finally {
        fs.rmSync(directory, {recursive: true, force: true});
      }
    }
    return testCredentials;
  }
});

//
// @protocols {Object}
// Returns an object representing the desired protocols
// for the `proxy` and `target` server.
//
Object.defineProperty(exports, 'protocols', {
  get: function () {
    delete this.protocols;
    return this.protocols = {
      target: exports.argv.target || 'http',
      proxy: exports.argv.proxy || 'http'
    };
  }
});

//
// @nextPort {number}
// Returns an auto-incrementing port for tests.
//
Object.defineProperty(exports, 'nextPort', {
  get: function () {
    var current = this.port || 9050;
    this.port = current + 1;
    return current;
  }
});

//
// @nextPortPair {Object}
// Returns an auto-incrementing pair of ports for tests.
//
Object.defineProperty(exports, 'nextPortPair', {
  get: function () {
    return {
      target: this.nextPort,
      proxy: this.nextPort
    };
  }
});

//
// ### function describe(prefix)
// #### @prefix {string} Prefix to use before the description
//
// Returns a string representing the protocols that this suite
// is testing based on CLI arguments.
//
exports.describe = function (prefix, base) {
  prefix = prefix || '';
  base   = base   || 'http';

  function protocol(endpoint) {
    return exports.protocols[endpoint] === 'https'
      ? base + 's'
      : base;
  }

  return [
    'node-http-proxy',
    prefix,
    [
      protocol('proxy'),
      '-to-',
      protocol('target')
    ].join('')
  ].filter(Boolean).join('/');
};

//
// Expose the CLI arguments
//
exports.argv = require('optimist').argv;

//
// Export additional helpers for `http` and `websockets`.
//
exports.http = require('./http');
exports.ws   = require('./ws');