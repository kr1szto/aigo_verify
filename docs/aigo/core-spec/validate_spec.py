"""Mechanical package checks, fixture-schema subset checks and financial reference calculations.
No dependencies. This is not an OpenAPI conformance validator or an application test runner.
"""
from pathlib import Path
import csv, json, re, sys, hashlib
from decimal import Decimal as D, ROUND_HALF_EVEN, ROUND_FLOOR
from datetime import datetime, date
from uuid import UUID
P=Path(__file__).resolve().parent
checks=[]
def require(test,message):
    if not test:raise AssertionError(message)
    checks.append(message)
def read(name):return json.loads((P/name).read_text())
def walk(value):
    if isinstance(value,dict):
        yield value
        for x in value.values():yield from walk(x)
    elif isinstance(value,list):
        for x in value:yield from walk(x)
def pointer(root,ref):
    require(ref.startswith('#/'),'reference is local: '+ref)
    item=root
    for part in ref[2:].split('/'):item=item[part.replace('~1','/').replace('~0','~')]
    return item

def valid(value,schema,root):
    """Evaluate the vocabulary used by the included positive/negative examples only.
    Deliberately limited: does not replace a certified Draft 2020-12 implementation.
    """
    if '$ref' in schema:return valid(value,pointer(root,schema['$ref']),root)
    if 'const' in schema and value!=schema['const']:return False
    if 'enum' in schema and value not in schema['enum']:return False
    if 'anyOf' in schema and not any(valid(value,s,root) for s in schema['anyOf']):return False
    if 'oneOf' in schema and sum(valid(value,s,root) for s in schema['oneOf'])!=1:return False
    if 'allOf' in schema and not all(valid(value,s,root) for s in schema['allOf']):return False
    if 'not' in schema and valid(value,schema['not'],root):return False
    if 'if' in schema:
        branch='then' if valid(value,schema['if'],root) else 'else'
        if branch in schema and not valid(value,schema[branch],root):return False
    typ=schema.get('type')
    if typ=='object' and not isinstance(value,dict):return False
    if typ=='array' and not isinstance(value,list):return False
    if typ=='string' and not isinstance(value,str):return False
    if typ=='integer' and (not isinstance(value,int) or isinstance(value,bool)):return False
    if typ=='number' and (not isinstance(value,(int,float)) or isinstance(value,bool)):return False
    if typ=='boolean' and not isinstance(value,bool):return False
    if typ=='null' and value is not None:return False
    if isinstance(value,dict):
        if any(k not in value for k in schema.get('required',[])):return False
        props=schema.get('properties',{})
        for k,v in value.items():
            if k in props:
                if not valid(v,props[k],root):return False
            elif schema.get('additionalProperties') is False:return False
            elif isinstance(schema.get('additionalProperties'),dict) and not valid(v,schema['additionalProperties'],root):return False
    if isinstance(value,list):
        if not schema.get('minItems',0)<=len(value)<=schema.get('maxItems',sys.maxsize):return False
        if schema.get('uniqueItems') and len({json.dumps(x,sort_keys=True) for x in value})!=len(value):return False
        if 'items' in schema and not all(valid(x,schema['items'],root) for x in value):return False
    if isinstance(value,str):
        if not schema.get('minLength',0)<=len(value)<=schema.get('maxLength',sys.maxsize):return False
        if 'pattern' in schema and not re.search(schema['pattern'],value):return False
        try:
            if schema.get('format')=='uuid':UUID(value)
            if schema.get('format')=='date':date.fromisoformat(value)
            if schema.get('format')=='date-time':datetime.fromisoformat(value.replace('Z','+00:00'))
            if schema.get('format')=='uri' and not re.match(r'^[A-Za-z][A-Za-z0-9+.-]*:',value):return False
        except ValueError:return False
    if isinstance(value,(int,float)) and not isinstance(value,bool):
        if value<schema.get('minimum',float('-inf')) or value>schema.get('maximum',float('inf')):return False
    return True

api=read('openapi.json'); mcp=read('mcp-tools.json'); dictionary=read('data-dictionary.json')
require(api['openapi']=='3.1.0','OpenAPI target profile declared')
for doc in [api]+[t[k] for t in mcp['tools'] for k in ['inputSchema','outputSchema']]:
    for obj in walk(doc):
        if '$ref' in obj:pointer(doc,obj['$ref'])
        if 'properties' in obj:
            require(len(obj.get('required',[]))==len(set(obj.get('required',[]))),'required keys unique')
            # Conditional schemas can require properties declared in the enclosing object.
            if obj.get('type')=='object':require(set(obj.get('required',[]))<=set(obj['properties']),'required object properties declared')
operations={}
for path,item in api['paths'].items():
    for method,op in item.items():
        require(op['operationId'] not in operations,'unique operation '+op['operationId']);operations[op['operationId']]=op
        params=op.get('parameters',[]); names=[(p['in'],p['name']) for p in params]
        require(len(names)==len(set(names)),'unique parameters '+op['operationId'])
        require({p['name'] for p in params if p['in']=='path'}==set(re.findall(r'{([^}]+)}',path)),'declared path parameters '+op['operationId'])
        require(all(p['required'] for p in params if p['in']=='path'),'required path parameters '+op['operationId'])
        require(bool(op.get('x-required-permission')),'permission specified '+op['operationId'])
        if method=='patch':require(('header','If-Match') in names,'patch has revision precondition '+op['operationId'])
        if method=='post' and op['operationId']!='handleMcp':require(('header','Idempotency-Key') in names,'post has replay protection '+op['operationId'])
require(len(mcp['tools'])==11,'eleven MCP read-only tools')
for tool in mcp['tools']:
    require(tool['annotations']['readOnlyHint'] and not tool['annotations']['destructiveHint'],'read-only '+tool['name'])
    require(tool['inputSchema'].get('additionalProperties') is False,'strict inputs '+tool['name'])
    require(tool['x-api-operation'] in operations,'mapped API operation '+tool['name'])
    op=operations[tool['x-api-operation']]
    params={p['name'] for p in op.get('parameters',[])}
    for name in tool['inputSchema']['properties']:
        mapped=tool.get('x-argument-map',{}).get(name,name)
        require(mapped in params,'mapped tool argument '+tool['name']+'/'+name)

spec=(P/'FUNCTIONAL_SPEC.md').read_text(); req=read('requirements-index.json')['requirements']
ids=re.findall(r'^\*\*([A-Z]+-\d{3})\*\*',spec,re.M)
require(len(ids)==len(set(ids)),'unique normative requirement IDs')
require(ids==[r['id'] for r in req],'requirement index matches document order')
scenario_ids=set(re.findall(r'@AS-\d{3}',(P/'acceptance.feature').read_text()))
for r in req:
    require(bool(r['relatedScenarioIds']),'related scenario design for '+r['id'])
    require(all('@'+s in scenario_ids for s in r['relatedScenarioIds']),'valid scenario references '+r['id'])
    require(r['id'] in spec.splitlines()[r['line']-1],'requirement index line '+r['id'])
trace=list(csv.DictReader((P/'rfp-traceability.csv').open()))
expected_rfp={f'RFP-{g}-{n:02}' for g,count in [('OBJ',8),('FR',20),('NFR',14),('VIEW',8),('AC',12)] for n in range(1,count+1)}
require({t['source_id'] for t in trace if t['source_id'].startswith('RFP-')}==expected_rfp,'all 62 formal RFP items mapped')
require(len({t['source_id'] for t in trace})==len(trace)==74,'unique 74 RFP/conversation trace rows')
for t in trace:
    require(bool(t['requirement_ids']) and set(t['requirement_ids'].split(';'))<=set(ids),'valid trace requirements '+t['source_id'])
    require(bool(t['acceptance_scenarios']) and all('@'+s in scenario_ids for s in t['acceptance_scenarios'].split(';')),'valid trace scenarios '+t['source_id'])

schemas=api['components']['schemas']; examples=read('fixtures/registry.json')
for key,schema in [('records','RegistryRecord'),('fields','FieldDefinition'),('principals','PrincipalRef'),('relationships','RegistryRelationship')]:
    for example in examples[key]:require(valid(example,schemas[schema],api),'fixture matches supported schema vocabulary '+schema)
detail=read('fixtures/detail-view.json')
for key,schema in [('deployments','Deployment'),('evidence','EvidenceReference')]:
    for example in detail[key]:require(valid(example,schemas[schema],api),'detail fixture matches '+schema)
for key,schema in [('access','AccessSnapshot'),('operations','OperationsView')]:require(valid(detail[key],schemas[schema],api),'detail fixture matches '+schema)
for mapping in read('fixtures/column-mapping.json')['mapping']:require(valid(mapping,schemas['ColumnMapping'],api),'valid column mapping '+mapping['sourceHeader'])
forecast=read('fixtures/forecast.json')
require(valid(forecast['scenarioInput'],schemas['ScenarioInput'],api),'forecast input matches supported schema vocabulary')
bad=dict(forecast['scenarioInput']);bad.pop('workloadUnits')
require(not valid(bad,schemas['ScenarioInput'],api),'explicit volume requires workloadUnits')
bad=dict(forecast['scenarioInput']['components'][0]);bad.pop('inputTokensPerUnit')
require(not valid(bad,schemas['ForecastComponent'],api),'token inputs required by component kind')
require(not valid({'sourceHeader':'Title','action':'EXISTING'},schemas['ColumnMapping'],api),'existing mapping requires field ID')
require(not valid({'sourceHeader':'Title','action':'IGNORE','fieldId':examples['fields'][0]['id']},schemas['ColumnMapping'],api),'ignored mapping forbids field ID')
with (P/'fixtures/initial-registry.csv').open(encoding='utf-8-sig',newline='') as f:csv_rows=list(csv.DictReader(f,delimiter=';'))
require(len(csv_rows)==len(examples['records']),'CSV and registry fixture counts agree')
require({r['AI Identifier'] for r in csv_rows}=={r['aiId'] for r in examples['records']},'CSV and JSON stable IDs agree')

# Independent decimal reference arithmetic for expected fixture results. Not production implementation.
MICRO=D('0.000001')
def normalized(v):return D(v).quantize(MICRO,rounding=ROUND_HALF_EVEN)
def allocate(amount,shares):
    total=normalized(amount);sign=-1 if total<0 else 1;units=int(abs(total)/MICRO)
    portions={k:D(v)/D(100) for k,v in shares.items()}
    require(sum(portions.values())<=1 and all(x>=0 for x in portions.values()),'valid allocation share total')
    if sum(portions.values())<1:portions['UNALLOCATED']=1-sum(portions.values())
    exact={k:units*v for k,v in portions.items()};counts={k:int(v.to_integral_value(rounding=ROUND_FLOOR)) for k,v in exact.items()}
    for k in sorted(counts,key=lambda k:(-(exact[k]-counts[k]),k))[:units-sum(counts.values())]:counts[k]+=1
    return {k:D(v)*MICRO*sign for k,v in counts.items()}
finance=read('fixtures/finance.json'); totals={}; allocations={}
for fact in finance['facts']:
    currency=fact['currency']; amount=normalized(fact['amount']);totals[currency]=totals.get(currency,D(0))+amount
    shares=allocate(fact['amount'],fact['shares']) if 'shares' in fact else {fact['aiId'] or 'UNALLOCATED':amount}
    require(sum(shares.values())==amount,'allocated line reconciles '+fact['key'])
    if currency=='EUR':
        for key,value in shares.items():allocations[key]=allocations.get(key,D(0))+value
require({k:format(v,'.6f') for k,v in totals.items()}==finance['expected']['sourceTotals'],'separate currency totals reconcile')
require({k:format(v,'.6f') for k,v in allocations.items()}==finance['expected']['allocatedEur'],'shared and direct allocations reconcile')
require(format(allocations['AI-042']/D(finance['expected']['documents']),'.12f')==finance['expected']['ai042EurPerDocument'],'unit economics expected result')
for case in finance['roundingCases']:require(allocate(case['amount'],case['shares'])=={k:D(v) for k,v in case['expected'].items()},'signed micro-unit residue case '+case['amount'])
for volume,expected in forecast['expectedByVolume'].items():
    result=D(0)
    for component in forecast['scenarioInput']['components']:
        if component['kind']=='TOKENS':result+=D(volume)*(D(component['inputTokensPerUnit'])*D(component['inputPricePerMillion'])+D(component['outputTokensPerUnit'])*D(component['outputPricePerMillion']))/D(1000000)
        else:result+=D(component['quantity'])*D(component['unitPrice'])*(D(volume) if component['kind']=='PER_UNIT' else 1)
    require(format(normalized(result),'.6f')==expected,'forecast expected result for '+volume+' units')
mtd=forecast['mtdExample'];require(D(mtd['actualToDate'])+D(mtd['remainingForecast'])==D(mtd['fullPeriodForecast']),'MTD included once')
require(normalized('1.0000005')==D('1.000000') and normalized('1.0000015')==D('1.000002'),'half-even normalization boundary cases')
summary={'status':'PASS','normativeRequirements':len(ids),'acceptanceScenarioDesigns':len(scenario_ids),'rfpItems':len(expected_rfp),'traceRows':len(trace),'apiPaths':len(api['paths']),'apiOperations':len(operations),'schemas':len(schemas),'dictionaryEntities':len(dictionary['entities']),'mcpTools':len(mcp['tools']),'mechanicalAssertions':len(checks),'limitations':['No implementation, provider, identity, security, load or recovery tests were run.','Fixture checking implements only the schema vocabulary used by these examples; it is not full JSON Schema/OpenAPI certification.','Traceability is a requirements/design navigation aid, not proof that every assertion has an implemented test.']}
if '--write-report' in sys.argv:(P/'validation-results.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary,indent=2))
