# API

GET /api/v1/algorithms returns names that passed actual startup round trips. POST /api/v1/run requires application/json and X-Lab: 1. Example body {"name":"ml-kem-768","changed":true,"runs":5,"message":"lab"}. Returns aggregate timings (ms), encoded key lengths, agreement count and last result. A modified signature experiment changes the verified message. No submitted code accepted. 400 invalid, 403 invalid host, 413 too large, 429 throttled.
