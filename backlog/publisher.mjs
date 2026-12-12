export function createEndpointPublisher({ current, publish, ready }) {
  let published = '', publishing = false;
  return async function tick() {
    const candidate = current();
    if (!candidate || candidate === published || publishing) return;
    publishing = true;
    try {
      if (await publish(candidate) !== true) return;
      published = candidate;
      if (current() === candidate) ready(candidate);
    } finally { publishing = false; }
  };
}
