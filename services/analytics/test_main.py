from fastapi.testclient import TestClient
from main import app
client=TestClient(app)
def test_balanced_journal():
    r=client.post('/finance/validate-journal',json={'reference':'J-001','lines':[{'account':'Cash','debit':'100','credit':'0'},{'account':'Sales','debit':'0','credit':'100'}]})
    assert r.status_code==200 and r.json()['balanced'] is True
def test_unbalanced_journal_rejected():
    r=client.post('/finance/validate-journal',json={'reference':'J-002','lines':[{'account':'Cash','debit':'100','credit':'0'},{'account':'Sales','debit':'0','credit':'90'}]})
    assert r.status_code==422
def test_tax():
    assert client.post('/finance/tax',json={'amount':'100','rate':'18'}).json()['gross']=='118.00'
