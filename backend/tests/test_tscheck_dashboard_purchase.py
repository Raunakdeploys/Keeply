from datetime import date, timedelta


def test_dashboard_contains_seeded_attention_item(client):
    response = client.get('/v1/dashboard')
    assert response.status_code == 200, response.text[:300]
    payload = response.json()
    assert payload['counts']['purchases'] >= 1
    assert any(item['kind'] == 'warranty' and 'Frame TV' in item['name'] for item in payload['expiring_soon'])


def test_purchase_create_round_trip(client):
    marker = 'tscheck-dashboard-purchase'
    response = client.post('/v1/purchases', json={
        'seller': marker,
        'purchase_date': date.today().isoformat(),
        'total': {'amount_minor': 199900, 'currency': 'INR'},
        'items': [{'name': 'tscheck-dashboard-item', 'category': 'Personal', 'price_amount_minor': 199900, 'warranty_months': 12}],
    })
    assert response.status_code == 201, response.text[:300]
    created = response.json()
    assert created['id']
    assert created['seller'] == marker
    assert created['items'][0]['name'] == 'tscheck-dashboard-item'
    fetched = client.get(f"/v1/purchases/{created['id']}")
    assert fetched.status_code == 200, fetched.text[:300]
    assert fetched.json()['id'] == created['id']
