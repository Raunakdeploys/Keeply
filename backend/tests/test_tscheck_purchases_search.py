def test_purchase_search_finds_created_fixture(client):
    marker = 'tscheck-search-seller'
    response = client.post('/v1/purchases', json={
        'seller': marker,
        'purchase_date': '2026-01-15',
        'total': {'amount_minor': 75000, 'currency': 'INR'},
        'items': [{'name': 'tscheck-search-item', 'category': 'Other'}],
    })
    assert response.status_code == 201, response.text[:300]
    created = response.json()
    result = client.get('/v1/purchases', params={'q': 'tscheck-search-item'})
    assert result.status_code == 200, result.text[:300]
    matches = result.json()['data']
    assert any(row['id'] == created['id'] for row in matches)
