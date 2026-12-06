import os
from decimal import Decimal, ROUND_HALF_UP
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
import psycopg
app=FastAPI(title="EnterpriseX Analytics",version="1.0.0")
class JournalLine(BaseModel):
    account: str = Field(min_length=2,max_length=80)
    debit: Decimal = Field(ge=0)
    credit: Decimal = Field(ge=0)
class JournalRequest(BaseModel):
    reference: str = Field(min_length=3,max_length=80)
    lines: list[JournalLine] = Field(min_length=2)
@app.get('/health')
def health():
    try:
        with psycopg.connect(os.getenv('DATABASE_URL','postgresql://enterprisex:change_me_locally@localhost:5432/enterprisex')) as conn: conn.execute('SELECT 1')
        return {'status':'ok','database':'connected'}
    except Exception:
        return {'status':'degraded','database':'unavailable'}
@app.post('/finance/validate-journal')
def validate_journal(body:JournalRequest):
    debit=sum((x.debit for x in body.lines),Decimal('0')).quantize(Decimal('.01'))
    credit=sum((x.credit for x in body.lines),Decimal('0')).quantize(Decimal('.01'))
    if debit != credit: raise HTTPException(422,detail={'message':'Journal is not balanced','debit':str(debit),'credit':str(credit)})
    return {'reference':body.reference,'balanced':True,'debit':str(debit),'credit':str(credit)}
@app.post('/finance/tax')
def calculate_tax(payload:dict):
    try:
        amount=Decimal(str(payload['amount'])); rate=Decimal(str(payload['rate']))
        if amount<0 or rate<0 or rate>100: raise ValueError()
        tax=(amount*rate/100).quantize(Decimal('.01'),rounding=ROUND_HALF_UP)
        return {'net':str(amount.quantize(Decimal('.01'))),'tax_rate':str(rate),'tax':str(tax),'gross':str((amount+tax).quantize(Decimal('.01')))}
    except (KeyError,ValueError,ArithmeticError): raise HTTPException(400,detail='Provide non-negative amount and tax rate from 0 to 100')
@app.get('/reports/summary')
def summary():
    url=os.getenv('DATABASE_URL','postgresql://enterprisex:change_me_locally@localhost:5432/enterprisex')
    try:
        with psycopg.connect(url) as conn:
            row=conn.execute("SELECT (SELECT count(*) FROM products),(SELECT count(*) FROM vendors),(SELECT count(*) FROM sales_orders),(SELECT COALESCE(sum(amount),0) FROM invoices WHERE kind='sales')").fetchone()
        return {'products':row[0],'vendors':row[1],'sales_orders':row[2],'sales_total':str(row[3])}
    except Exception: raise HTTPException(503,detail='Reporting database unavailable')
