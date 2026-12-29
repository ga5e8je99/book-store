// Sends a query and a mutation to a running dev server and prints the replies.
// Usage: node scripts/graphql-smoke.mjs [http://localhost:3000/api/graphql]
const endpoint = process.argv[2] || 'http://localhost:3000/api/graphql';

const send = async (label, body) => {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  console.log('\n=== ' + label + ' (HTTP ' + res.status + ') ===');
  console.log(JSON.stringify(json, null, 2));
  return json;
};

const summary = await send('catalogSummary', {
  query: '{ catalogSummary { titles stock averagePrice orders revenue categories { category titles stock } } }',
});

const catalog = await send('books(category: "Story", limit: 3)', {
  query: 'query Books($category: String, $limit: Int) { books(category: $category, limit: $limit) { id title author price stock } }',
  variables: { category: 'Story', limit: 3 },
});

const firstId = catalog.data?.books?.[0]?.id;
if (firstId) {
  const placed = await send('placeOrder (mutation)', {
    query: `mutation Place($input: PlaceOrderInput!) {
      placeOrder(input: $input) {
        errors { field message }
        order { orderId amount itemsCount paymentMethod cardLabel status items { title price quantity } }
      }
    }`,
    variables: {
      input: {
        customerName: 'GraphQL Smoke Test',
        customerEmail: 'graphql.smoke@example.com',
        phone: '01000000000',
        address: '1 Test Street',
        city: 'Cairo',
        paymentMethod: 'card',
        cardNumber: '4242 4242 4242 4242',
        items: [{ bookId: firstId, quantity: 2 }],
      },
    },
  });

  await send('order by the ref the mutation returned', {
    query: 'query Order($id: ID!) { order(id: $id) { orderId amount status itemsCount } }',
    variables: { id: placed.data?.placeOrder?.order?.orderId },
  });
}

await send('placeOrder with an unknown book (errors, not a crash)', {
  query: `mutation { placeOrder(input: { customerName: "X", customerEmail: "x@example.com", items: [{ bookId: "nope", quantity: 1 }] }) { errors { field message } order { orderId } } }`,
});

console.log('\ncatalog titles =', summary.data?.catalogSummary?.titles);
