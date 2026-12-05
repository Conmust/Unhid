# @unhid/sdk

One function: log a receipt every time your backend collects, stores, or
shares a piece of user data.

```js
const { UnhidClient } = require('@unhid/sdk');

const receipt = new UnhidClient({
  apiKey: process.env.UNHID_API_KEY,
});

// At the call site where you actually collect/store/share the data:
receipt.log({
  user_id: user.id,
  field: 'ip_address',
  purpose: 'fraud_detection',
  retention_days: 30,
  shared_with: [], // e.g. ['Stripe'] if a third party gets it
});
```

Events are batched in memory and flushed on an interval. A dropped receipt
never throws past the call site -- logging shouldn't be able to break the
thing it's instrumenting.

Call `await receipt.close()` on shutdown to flush anything still queued.
