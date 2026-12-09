def test_reminders_and_notifications_endpoints_expose_seeded_data(client):
    reminders = client.get('/v1/notifications')
    assert reminders.status_code == 200, reminders.text[:300]
    assert any('Warranty' in row['title'] for row in reminders.json())

    settings = client.get('/v1/settings/notifications')
    assert settings.status_code == 200, settings.text[:300]
    payload = settings.json()
    assert isinstance(payload['email_enabled'], bool)
    assert isinstance(payload['in_app_enabled'], bool)
    assert payload['warranty_days']
