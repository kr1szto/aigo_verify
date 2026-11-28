"""Generate storage-independent target contracts; uses Python standard library only."""
from pathlib import Path
import json

HERE = Path(__file__).resolve().parent
S = {}
def ref(name): return {'$ref':'#/components/schemas/'+name}
def string(maximum=200, **kwargs): return {'type':'string','maxLength':maximum,**kwargs}
def enum(*values): return {'type':'string','enum':list(values)}
def array(item, maximum=1000, **kwargs): return {'type':'array','items':item,'maxItems':maximum,**kwargs}
def nullable(schema): return {'anyOf':[schema,{'type':'null'}]}
def obj(properties, required=(), **kwargs): return {'type':'object','properties':properties,'required':list(required),'additionalProperties':False,**kwargs}
def define(name, properties, required=()): S[name]=obj(properties,required); return ref(name)
uuid={'type':'string','format':'uuid'}
time={'type':'string','format':'date-time'}
day={'type':'string','format':'date'}
month={'type':'string','pattern':r'^\d{4}-(0[1-9]|1[0-2])$'}
aiid={'type':'string','pattern':r'^[A-Z0-9][A-Z0-9._-]{0,47}$','maxLength':48}
money={'type':'string','pattern':r'^-?(?:0|[1-9][0-9]{0,29})\.[0-9]{6}$','description':'Exact normalized amount at six decimal places; never IEEE floating point.'}
decimal={'type':'string','pattern':r'^-?(?:0|[1-9][0-9]{0,29})(?:\.[0-9]{1,12})?$'}
reason=string(2000,minLength=1)
uri={'type':'string','format':'uri','maxLength':4000}
base={'id':uuid,'workspaceId':uuid,'revision':{'type':'integer','minimum':1},'createdAt':time,'updatedAt':time}
record_type=enum('AI_SYSTEM','AI_TOOL','SHARED_AI_SERVICE')
environment=enum('DEV','TEST','PROD')
phase=enum('DEFINE','ASSESS','DESIGN','BUILD_TEST','RELEASE_REVIEW','OPERATE','RETIRING','RETIRED')
coverage_state=enum('COMPLETE','PARTIAL','UNAVAILABLE','UNKNOWN','NOT_APPLICABLE')
S['Money']=money; S['Decimal']=decimal; S['Month']=month; S['AiId']=aiid
S['CustomValue']={'anyOf':[string(20000),{'type':'integer','minimum':-9007199254740991,'maximum':9007199254740991},{'type':'boolean'},array(uuid,100),{'type':'null'}]}
values={'type':'object','additionalProperties':ref('CustomValue')}
def fields_input(properties,required=()): return obj({**properties,'reason':reason},[*required,'reason'])
def entity(name,properties,required=()): return define(name,{**base,**properties},['id','workspaceId','revision',*required])
def change(name,properties,required=()): return define(name,{**properties,'reason':reason},[*required,'reason'])

define('Coverage',{'status':coverage_state,'dimensions':{'type':'object','additionalProperties':coverage_state},'requiredScopes':array(string(2000),1000),'successfulScopes':array(string(2000),1000),'excludedScopes':array(string(2000),1000),'reasonCodes':array(string(100),100),'verifiedAt':nullable(time)},['status','dimensions','reasonCodes'])
define('Provenance',{'connectionId':uuid,'sourceSystem':string(100),'sourceRecordId':string(2048),'sourceUri':nullable(uri),'snapshotId':uuid,'observedAt':time,'sourceDataAsOf':nullable(time),'version':nullable(string(500)),'hash':nullable(string(128)),'retrievalOutcome':enum('SUCCEEDED','PARTIAL','FAILED','INACCESSIBLE','MISSING','UNSUPPORTED'),'freshness':enum('FRESH','STALE','NEVER','INVALID_TIMESTAMP','UNKNOWN'),'coverage':ref('Coverage')},['connectionId','sourceSystem','snapshotId','observedAt','retrievalOutcome','freshness','coverage'])
define('ResponseMeta',{'generatedAt':time,'asOf':nullable(time),'registryPublicationId':nullable(uuid),'snapshotIds':array(uuid,1000),'scope':obj({'aiIds':array(aiid,1000),'environments':array(environment,3),'period':nullable(month),'basis':nullable(enum('ACTUAL','AMORTIZED')),'view':nullable(enum('INCURRED','ALLOCATED'))},[]),'coverage':ref('Coverage'),'warnings':array(string(2000),100),'traceId':string(100)},['generatedAt','scope','coverage','warnings','traceId'])
define('Page',{'nextCursor':nullable(string(4000)),'limit':{'type':'integer','minimum':1,'maximum':100}},['nextCursor','limit'])
define('Problem',{'type':uri,'title':string(200),'status':{'type':'integer','minimum':400,'maximum':599},'code':string(100),'detail':string(4000),'traceId':string(100),'currentRevision':{'type':'integer','minimum':1},'fieldErrors':array(obj({'path':string(500),'code':string(100),'message':string(2000),'row':{'type':'integer','minimum':1},'header':string(200),'fieldId':uuid},['path','code','message']),1000)},['type','title','status','code','detail','traceId'])

define('PrincipalRef',{'tenantId':uuid,'objectId':uuid,'kind':enum('USER','GROUP','SERVICE_PRINCIPAL','MANAGED_IDENTITY','EXTERNAL'),'displayName':string(500),'resolution':enum('RESOLVED','UNRESOLVED','INACTIVE','UNKNOWN'),'originalLabel':nullable(string(500)),'validatedAt':nullable(time)},['kind','displayName','resolution'])
owner_role=enum('BUSINESS','PRODUCT','TECHNICAL','OPERATIONS','DATA_SCIENCE')
entity('OwnershipAssignment',{'aiId':aiid,'role':owner_role,'principal':ref('PrincipalRef'),'isPrimary':{'type':'boolean'},'effectiveFrom':day,'effectiveTo':nullable(day),'reason':reason},['aiId','role','principal','isPrimary','effectiveFrom'])
define('OwnerInput',{'role':owner_role,'principalObjectId':uuid,'isPrimary':{'type':'boolean'},'effectiveFrom':day},['role','principalObjectId','isPrimary'])
change('OwnershipInput',{'aiId':aiid,'role':owner_role,'principalObjectId':uuid,'isPrimary':{'type':'boolean'},'effectiveFrom':day,'effectiveTo':nullable(day)},['aiId','role','principalObjectId','isPrimary','effectiveFrom'])
context=define('UseContext',{'intendedUse':string(6000),'prohibitedUses':string(6000),'users':string(4000),'affectedPeople':string(4000),'humanOversight':string(4000),'aiFunction':array(enum('ML','GENAI','RAG','AGENT','DECISION_SUPPORT','HYBRID'),6),'autonomy':string(500),'dataCategories':array(string(200),100),'sensitivity':string(200),'recordedAiActRoles':array(enum('PROVIDER','DEPLOYER','OTHER','UNASSESSED'),4),'classification':string(500),'classificationMethodology':nullable(string(500)),'criticality':enum('UNASSESSED','LOW','MEDIUM','HIGH','CRITICAL')},[])
entity('RegistryRecord',{'aiId':aiid,'recordType':record_type,'name':string(200,minLength=1),'purpose':string(6000,minLength=1),'businessArea':string(120,minLength=1),'phase':phase,'paused':{'type':'boolean'},'pauseReason':nullable(reason),'ownership':array(ref('OwnershipAssignment'),100),'useContext':context,'customValues':values,'assessmentState':enum('NOT_STARTED','IN_PROGRESS','RECORDED','REVIEW_DUE','EXPIRED'),'approvalState':enum('NONE','PENDING','APPROVED','CONDITIONAL','REJECTED','EXPIRED'),'lastReview':nullable(day),'nextReview':nullable(day),'qualityFlags':array(string(100),100),'publicationId':uuid},['aiId','recordType','name','purpose','businessArea','phase','paused','ownership','customValues','publicationId'])
change('RecordCreate',{'aiId':aiid,'recordType':record_type,'name':string(200,minLength=1),'purpose':string(6000,minLength=1),'businessArea':string(120,minLength=1),'ownership':array(ref('OwnerInput'),100,minItems=1),'useContext':context,'customValues':values},['recordType','name','purpose','businessArea','ownership'])
change('RecordPatch',{'name':string(200,minLength=1),'purpose':string(6000,minLength=1),'businessArea':string(120,minLength=1),'useContext':context,'customValues':values},[])
change('TransitionInput',{'targetPhase':phase,'deploymentId':uuid,'decisionId':uuid,'readinessVersion':string(200)},['targetPhase'])
change('PauseInput',{'paused':{'type':'boolean'}},['paused'])
change('TypeConversionInput',{'targetType':record_type},['targetType'])
change('CommitPreviewInput',{'previewId':uuid,'acknowledgedWarnings':array(string(100),100)},['previewId'])
change('BulkEditInput',{'records':array(obj({'aiId':aiid,'revision':{'type':'integer','minimum':1}},['aiId','revision']),500,minItems=1),'changes':ref('RecordPatch')},['records','changes'])
entity('RegistryRelationship',{'fromAiId':aiid,'toAiId':aiid,'relationshipType':enum('USES','RELATED_TO'),'environment':nullable(environment),'active':{'type':'boolean'},'reason':reason},['fromAiId','toAiId','relationshipType','active'])
change('RelationshipInput',{'fromAiId':aiid,'toAiId':aiid,'relationshipType':enum('USES','RELATED_TO'),'environment':nullable(environment)},['fromAiId','toAiId','relationshipType'])

field_type=enum('TEXT','LONG_TEXT','INTEGER','DECIMAL','DATE','BOOLEAN','SINGLE_CHOICE','MULTI_CHOICE','URL')
field_props={'label':string(120,minLength=1),'helpText':string(2000),'type':field_type,'applicableRecordTypes':array(record_type,3,minItems=1),'requiredAtPhases':array(phase,8),'classification':string(200),'defaultVisible':{'type':'boolean'},'readPermission':string(100),'writePermission':string(100),'validation':obj({'minLength':{'type':'integer','minimum':0},'maxLength':{'type':'integer','minimum':1},'minimum':decimal,'maximum':decimal,'pattern':string(1000),'decimalPlaces':{'type':'integer','minimum':0,'maximum':12}},[]),'options':array(obj({'id':uuid,'label':string(200),'archived':{'type':'boolean'}},['id','label','archived']),500)}
entity('FieldDefinition',{**field_props,'sourceKind':enum('REGISTRY','OBSERVED','CALCULATED'),'semanticKey':nullable(string(200)),'system':{'type':'boolean'},'archived':{'type':'boolean'}},['label','type','applicableRecordTypes','requiredAtPhases','defaultVisible','system','archived'])
change('FieldCreate',field_props,['label','type','applicableRecordTypes','defaultVisible'])
change('FieldPatch',{k:v for k,v in field_props.items() if k!='type'},[])
change('FieldConversionInput',{'targetType':field_type,'dateFormat':string(100),'decimalSeparator':enum('.',','),'optionMappings':{'type':'object','additionalProperties':uuid}},['targetType'])
filter_condition=define('FilterCondition',{'fieldId':uuid,'operator':enum('EQ','NE','CONTAINS','IN','GT','GTE','LT','LTE','IS_EMPTY','IS_NOT_EMPTY'),'value':ref('CustomValue')},['fieldId','operator'])
entity('SavedView',{'name':string(120,minLength=1),'visibility':enum('PERSONAL','SHARED'),'recordTypes':array(record_type,3),'columns':array(obj({'fieldId':uuid,'visible':{'type':'boolean'},'width':{'type':'integer','minimum':80,'maximum':600}},['fieldId','visible']),200),'filters':array(filter_condition,100),'sort':array(obj({'fieldId':uuid,'direction':enum('ASC','DESC')},['fieldId','direction']),10),'includeRetired':{'type':'boolean'}},['name','visibility','columns','filters','sort','includeRetired'])
change('SavedViewInput',{k:v for k,v in S['SavedView']['properties'].items() if k not in base},['name','visibility','columns'])

define('ColumnMapping',{'sourceHeader':string(200),'action':enum('EXISTING','CREATE','IGNORE'),'fieldId':uuid,'newField':ref('FieldCreate'),'blankPolicy':enum('KEEP_EXISTING','CLEAR_EXISTING'),'dateFormat':string(100),'decimalSeparator':enum('.',','),'optionMappings':{'type':'object','additionalProperties':uuid},'systemValueMappings':{'type':'object','additionalProperties':string(200)}},['sourceHeader','action'])
S['ColumnMapping']['allOf']=[{'if':{'properties':{'action':{'const':'EXISTING'}}},'then':{'required':['fieldId'],'not':{'required':['newField']}}},{'if':{'properties':{'action':{'const':'CREATE'}}},'then':{'required':['newField'],'not':{'required':['fieldId']}}},{'if':{'properties':{'action':{'const':'IGNORE'}}},'then':{'not':{'anyOf':[{'required':['fieldId']},{'required':['newField']}]}}}]
entity('MappingProfile',{'name':string(120),'version':{'type':'integer','minimum':1},'mappings':array(ref('ColumnMapping'),200),'mode':enum('CREATE_ONLY','CREATE_AND_UPDATE'),'defaultRecordType':nullable(record_type),'generateMissingIds':{'type':'boolean'}},['name','version','mappings','mode','generateMissingIds'])
change('ProfileInput',{k:v for k,v in S['MappingProfile']['properties'].items() if k not in base and k!='version'},['name','mappings','mode','generateMissingIds'])
entity('ImportBatch',{'status':enum('UPLOADED','PREVIEWING','PREVIEW_READY','COMMITTING','COMMITTED','FAILED','EXPIRED','DISCARDED'),'fileName':string(500),'fileSha256':string(64,pattern='^[a-f0-9]{64}$'),'headers':array(string(200),200),'rows':{'type':'integer','minimum':0,'maximum':20000},'previewId':nullable(uuid),'baseRegistryRevision':{'type':'integer','minimum':0},'schemaRevision':{'type':'integer','minimum':1},'expiresAt':time,'result':nullable(obj({'added':{'type':'integer','minimum':0},'updated':{'type':'integer','minimum':0},'unchanged':{'type':'integer','minimum':0},'generatedIds':array(aiid,20000),'publicationId':uuid},['added','updated','unchanged','publicationId']))},['status','fileName','fileSha256','headers','rows','expiresAt'])
define('ImportUpload',{'file':{'type':'string','format':'binary'},'delimiter':enum('AUTO',',',';','TAB'),'encoding':enum('UTF-8'),'headerRow':{'type':'integer','minimum':1,'maximum':50}},['file'])
change('ImportPreviewInput',{'mappingProfileId':uuid,'mappingProfileRevision':{'type':'integer','minimum':1},'mappings':array(ref('ColumnMapping'),200),'mode':enum('CREATE_ONLY','CREATE_AND_UPDATE'),'defaultRecordType':record_type,'generateMissingIds':{'type':'boolean'}},['mode','generateMissingIds'])
entity('PreviewResult',{'kind':enum('IMPORT','FIELD_CONVERSION','TYPE_CONVERSION'),'baseRegistryRevision':{'type':'integer','minimum':0},'schemaRevision':{'type':'integer','minimum':1},'expiresAt':time,'counts':obj({'new':{'type':'integer'},'updated':{'type':'integer'},'unchanged':{'type':'integer'},'retainedAbsent':{'type':'integer'},'newFields':{'type':'integer'}},[]),'changes':array(obj({'aiId':nullable(aiid),'sourceRow':{'type':'integer','minimum':1},'operation':enum('CREATE','UPDATE','UNCHANGED'),'fieldId':uuid,'before':ref('CustomValue'),'after':ref('CustomValue')},['operation']),20000),'errors':array(S['Problem']['properties']['fieldErrors']['items'],1000),'warnings':array(string(2000),1000)},['kind','expiresAt','counts','changes','errors','warnings'])

entity('Deployment',{'aiId':aiid,'environment':environment,'originalEnvironment':nullable(string(100)),'mode':enum('AZURE','SAAS','EXTERNAL_API','ON_PREM'),'declaredName':string(200),'declaredVersion':nullable(string(500)),'observedState':enum('PLANNED','DEPLOYED','DISABLED','RETIRED','UNKNOWN'),'configurationHash':nullable(string(128)),'region':nullable(string(200)),'subscriptionId':nullable(uuid),'resourceGroup':nullable(string(200)),'endpointReferences':array(uri,100),'releaseEvidenceId':nullable(uuid),'provenance':array(ref('Provenance'),100)},['aiId','environment','mode','declaredName','observedState'])
change('DeploymentInput',{'aiId':aiid,'environment':environment,'mode':enum('AZURE','SAAS','EXTERNAL_API','ON_PREM'),'declaredName':string(200),'declaredVersion':nullable(string(500)),'technicalOwnerObjectId':uuid,'operatingTeamObjectId':uuid,'sourceMappingIds':array(uuid,100)},['aiId','environment','mode','declaredName'])
entity('TechnicalAsset',{'provider':string(100),'nativeId':string(2048),'assetType':enum('RESOURCE','MODEL','AGENT','API','PROMPT_REFERENCE','RAG_INDEX','DATASET','REPOSITORY','OTHER'),'name':string(500),'normalizedNativeId':string(2048),'properties':{'type':'object','additionalProperties':ref('CustomValue')},'provenance':ref('Provenance')},['provider','nativeId','assetType','name','normalizedNativeId','provenance'])
entity('SourceMapping',{'aiId':aiid,'deploymentId':nullable(uuid),'connectionId':uuid,'nativeId':string(2048),'mappingRole':enum('PRIMARY_COST_OWNER','SUPPORTS','DEPLOYED_AS','EVIDENCE'),'active':{'type':'boolean'},'effectiveFrom':day,'effectiveTo':nullable(day),'sourceClaimedAiId':nullable(aiid),'lastSuccessAt':nullable(time)},['aiId','connectionId','nativeId','mappingRole','active','effectiveFrom'])
change('MappingInput',{'aiId':aiid,'deploymentId':nullable(uuid),'connectionId':uuid,'nativeId':string(2048,minLength=1),'mappingRole':enum('PRIMARY_COST_OWNER','SUPPORTS','DEPLOYED_AS','EVIDENCE'),'effectiveFrom':day,'effectiveTo':nullable(day)},['aiId','connectionId','nativeId','mappingRole','effectiveFrom'])
entity('Connection',{'name':string(200),'provider':enum('AZURE_RESOURCE_GRAPH','ENTRA_GRAPH','AZURE_RBAC_PIM','FOUNDRY','AZURE_ML','AZURE_DEVOPS','AZURE_MONITOR','AZURE_COST_MANAGEMENT','APIM','GIT','DOCUMENTATION'),'tenantId':uuid,'endpoint':uri,'scopes':array(string(2000),1000),'enabled':{'type':'boolean'},'credentialReference':string(500),'credentialPresent':{'type':'boolean'},'intervalMinutes':{'type':'integer','minimum':5,'maximum':10080},'staleAfterMinutes':{'type':'integer','minimum':5},'capabilityProfileId':uuid,'ownerObjectId':uuid},['name','provider','tenantId','scopes','enabled','credentialPresent','intervalMinutes','staleAfterMinutes'])
change('ConnectionInput',{k:v for k,v in S['Connection']['properties'].items() if k not in base and k!='credentialPresent'},['name','provider','tenantId','scopes','enabled','intervalMinutes','staleAfterMinutes'])
entity('CapabilityProfile',{'connectionId':uuid,'providerApiVersions':array(string(100),100),'supportedAssetTypes':array(string(200),100),'supportedFields':array(string(200),500),'requiredPermissions':array(string(500),200),'accessDimensions':array(string(100),10),'limits':array(string(2000),100),'qualificationState':enum('UNTESTED','MOCK_TESTED','LIVE_TESTED','UNSUPPORTED'),'qualifiedAt':nullable(time)},['connectionId','qualificationState','limits'])
entity('CollectionRun',{'connectionId':uuid,'jobKind':enum('COLLECTION','IMPORT','RECALCULATION','EXPORT','EVIDENCE_CHECK','RETENTION','BULK_EDIT','SCHEMA_MIGRATION','CHAT'),'status':enum('QUEUED','RUNNING','RETRY_WAIT','SUCCEEDED','PARTIAL','FAILED','CANCELLED'),'attempt':{'type':'integer','minimum':0},'leaseExpiresAt':nullable(time),'startedAt':nullable(time),'completedAt':nullable(time),'processedCount':{'type':'integer','minimum':0},'coverage':ref('Coverage'),'errorCode':nullable(string(100)),'retryAt':nullable(time),'resultId':nullable(uuid),'resultUri':nullable(uri),'requestedByObjectId':nullable(uuid)},['jobKind','status','attempt','processedCount','coverage'])
define('JobAccepted',{'jobId':uuid,'statusUri':uri},['jobId','statusUri'])
entity('ObservationSnapshot',{'connectionId':uuid,'aiId':nullable(aiid),'deploymentId':nullable(uuid),'sourceAsOf':nullable(time),'observedAt':time,'coverage':ref('Coverage'),'complete':{'type':'boolean'},'provenance':array(ref('Provenance'),1000)},['connectionId','observedAt','coverage','complete'])

entity('AccessEntitlement',{'aiId':aiid,'deploymentId':nullable(uuid),'principal':ref('PrincipalRef'),'roleDefinitionId':string(2048),'roleName':string(500),'assignmentId':string(2048),'scope':string(2048),'derivation':enum('DIRECT','INHERITED','GROUP','APPLICATION'),'membershipPath':array(string(500),100),'condition':nullable(string(4000)),'denyReference':nullable(string(2048)),'privilegeState':enum('ACTIVE','ELIGIBLE','EXPIRED','UNKNOWN'),'accessDimension':enum('CONTROL_PLANE','DIRECTORY','PIM','DATA_PLANE','APPLICATION'),'provenance':ref('Provenance')},['aiId','principal','roleDefinitionId','scope','derivation','privilegeState','accessDimension','provenance'])
entity('AccessSnapshot',{'aiId':aiid,'deploymentId':nullable(uuid),'reportState':enum('OBSERVED_GRANTS','VERIFIED_FOR_SUPPORTED_SCOPE','PARTIAL','UNAVAILABLE','NOT_APPLICABLE'),'coverage':ref('Coverage'),'entitlements':array(ref('AccessEntitlement'),100),'observedAt':time,'sourceLinks':array(uri,100)},['aiId','reportState','coverage','entitlements','observedAt'])
entity('AccessReview',{'aiId':aiid,'accessSnapshotId':uuid,'status':enum('DRAFT','OPEN','IN_PROGRESS','COMPLETED','CANCELLED'),'dueDate':day,'reviewerObjectIds':array(uuid,100),'items':array(obj({'entitlementId':uuid,'disposition':enum('CONFIRM','REQUEST_REMOVAL','REQUEST_CHANGE','MARK_UNKNOWN'),'reason':reason,'evidenceIds':array(uuid,100),'actionId':nullable(uuid)},['entitlementId','disposition','reason']),1000)},['aiId','accessSnapshotId','status','dueDate','reviewerObjectIds','items'])
change('AccessReviewInput',{'aiId':aiid,'accessSnapshotId':uuid,'dueDate':day,'reviewerObjectIds':array(uuid,100,minItems=1)},['aiId','accessSnapshotId','dueDate','reviewerObjectIds'])
change('AccessDispositionInput',{'items':S['AccessReview']['properties']['items']},['items'])
entity('OperationsView',{'aiId':aiid,'environment':nullable(environment),'from':time,'to':time,'health':enum('HEALTHY','DEGRADED','UNHEALTHY','UNKNOWN'),'metrics':array(obj({'name':string(200),'value':nullable(decimal),'unit':string(100),'aggregation':string(100),'coverage':ref('Coverage')},['name','value','unit','coverage']),100),'logLinks':array(obj({'label':string(200),'uri':uri,'sourceSystem':string(100)},['label','uri','sourceSystem']),100),'provenance':array(ref('Provenance'),100)},['aiId','from','to','health','metrics','logLinks'])
entity('EvidenceReference',{'aiId':aiid,'deploymentId':nullable(uuid),'category':string(100),'title':string(500),'sourceSystem':string(100),'sourceRecordId':string(2048),'canonicalUri':uri,'sourceVersion':nullable(string(500)),'sha256':nullable(string(64)),'availability':enum('AVAILABLE','MISSING','INACCESSIBLE','EXPIRED','UNVERIFIED','UNSUPPORTED'),'classification':string(200),'observedAt':nullable(time),'expiresAt':nullable(time)},['aiId','category','title','canonicalUri','availability','classification'])
change('EvidenceInput',{'aiId':aiid,'deploymentId':nullable(uuid),'category':string(100),'title':string(500),'sourceSystem':string(100),'sourceRecordId':string(2048),'canonicalUri':uri,'sourceVersion':nullable(string(500)),'classification':string(200),'expiresAt':nullable(time)},['aiId','category','title','canonicalUri','classification'])

entity('Assessment',{'aiId':aiid,'assessmentType':string(200),'methodologyVersion':string(200),'status':enum('DRAFT','IN_PROGRESS','COMPLETED','SUPERSEDED','EXPIRED'),'assessorObjectId':uuid,'scope':string(4000),'conclusion':nullable(string(6000)),'evidenceIds':array(uuid,100),'reviewDue':nullable(day)},['aiId','assessmentType','methodologyVersion','status','assessorObjectId','scope','evidenceIds'])
change('AssessmentInput',{k:v for k,v in S['Assessment']['properties'].items() if k not in base and k not in ('status','conclusion')},['aiId','assessmentType','methodologyVersion','assessorObjectId','scope'])
entity('Risk',{'aiId':aiid,'deploymentId':nullable(uuid),'scenario':string(6000),'methodologyVersion':string(200),'inherentRating':nullable(string(100)),'residualRating':nullable(string(100)),'status':enum('OPEN','MITIGATING','ACCEPTED','CLOSED'),'acceptanceOwnerObjectId':uuid,'controlIds':array(uuid,100),'evidenceIds':array(uuid,100),'nextReview':nullable(day)},['aiId','scenario','methodologyVersion','status','controlIds','evidenceIds'])
change('RiskInput',{k:v for k,v in S['Risk']['properties'].items() if k not in base},['aiId','scenario','methodologyVersion'])
entity('Control',{'aiId':aiid,'name':string(300),'ownerObjectId':uuid,'applicability':enum('APPLICABLE','NOT_APPLICABLE','UNKNOWN'),'implementation':enum('NOT_STARTED','IN_PROGRESS','IMPLEMENTED','RETIRED'),'testResult':enum('PASS','FAIL','UNKNOWN','NOT_APPLICABLE'),'evidenceIds':array(uuid,100),'validUntil':nullable(day)},['aiId','name','applicability','implementation','testResult','evidenceIds'])
change('ControlInput',{k:v for k,v in S['Control']['properties'].items() if k not in base},['aiId','name'])
entity('Decision',{'aiId':aiid,'deploymentId':nullable(uuid),'decisionType':enum('RELEASE','RISK_ACCEPTANCE','ASSESSMENT','EXCEPTION','RETIREMENT'),'state':enum('DRAFT','SUBMITTED','IN_REVIEW','APPROVED','APPROVED_WITH_CONDITIONS','REJECTED','WITHDRAWN','SUPERSEDED','EXPIRED'),'registryPublicationId':uuid,'policyVersion':string(200),'requesterObjectId':uuid,'approverObjectIds':array(uuid,100),'evidenceIds':array(uuid,100),'conditions':array(obj({'id':uuid,'description':string(2000),'ownerObjectId':uuid,'dueDate':day,'blocksRelease':{'type':'boolean'},'state':enum('OPEN','SATISFIED','EXPIRED'),'evidenceIds':array(uuid,100)},['id','description','ownerObjectId','blocksRelease','state']),100),'validUntil':nullable(time),'supersedesId':nullable(uuid)},['aiId','decisionType','state','registryPublicationId','policyVersion','requesterObjectId','evidenceIds','conditions'])
change('ReviewInput',{'aiId':aiid,'deploymentId':nullable(uuid),'decisionType':S['Decision']['properties']['decisionType'],'registryPublicationId':uuid,'policyVersion':string(200),'evidenceIds':array(uuid,100)},['aiId','decisionType','registryPublicationId','policyVersion','evidenceIds'])
change('DecisionInput',{'outcome':enum('APPROVED','APPROVED_WITH_CONDITIONS','REJECTED'),'conditions':S['Decision']['properties']['conditions'],'validUntil':nullable(time)},['outcome'])
entity('ReadinessResult',{'aiId':aiid,'deploymentId':nullable(uuid),'result':enum('PASS','FAIL','UNKNOWN','WAIVED'),'policyVersion':string(200),'registryPublicationId':uuid,'checks':array(obj({'code':string(100),'result':enum('PASS','FAIL','UNKNOWN','WAIVED'),'blocking':{'type':'boolean'},'evidenceIds':array(uuid,100),'exceptionDecisionId':nullable(uuid)},['code','result','blocking','evidenceIds']),500),'evaluatedAt':time},['aiId','result','policyVersion','registryPublicationId','checks','evaluatedAt'])
entity('Finding',{'aiId':nullable(aiid),'assetId':nullable(uuid),'findingType':string(100),'severity':enum('INFO','LOW','MEDIUM','HIGH','CRITICAL'),'state':enum('OPEN','ACKNOWLEDGED','IN_PROGRESS','RESOLVED','ACCEPTED_EXCEPTION','FALSE_POSITIVE'),'ruleVersion':string(200),'title':string(300),'evidenceIds':array(uuid,100),'ownerObjectId':nullable(uuid),'dueDate':nullable(day),'firstSeen':time,'lastSeen':time,'resolutionReason':nullable(reason),'exceptionDecisionId':nullable(uuid),'recurrenceOfId':nullable(uuid)},['findingType','severity','state','ruleVersion','title','evidenceIds','firstSeen','lastSeen'])
change('FindingUpdate',{'state':S['Finding']['properties']['state'],'ownerObjectId':nullable(uuid),'dueDate':nullable(day),'resolutionEvidenceIds':array(uuid,100),'exceptionDecisionId':nullable(uuid)},[])
entity('IncidentReference',{'aiIds':array(aiid,100,minItems=1),'sourceSystem':string(100),'nativeId':string(2048),'canonicalUri':nullable(uri),'title':string(500),'severity':enum('LOW','MEDIUM','HIGH','CRITICAL'),'state':string(100),'ownerObjectId':nullable(uuid),'occurredAt':time,'evidenceIds':array(uuid,100)},['aiIds','sourceSystem','title','severity','state','occurredAt'])
change('IncidentInput',{k:v for k,v in S['IncidentReference']['properties'].items() if k not in base},['aiIds','sourceSystem','title','severity','state','occurredAt'])
entity('Exception',{'aiId':aiid,'findingIds':array(uuid,100),'requirementCode':string(100),'rationale':string(6000),'compensatingControls':array(uuid,100),'riskOwnerObjectId':uuid,'decisionId':nullable(uuid),'state':enum('REQUESTED','UNDER_REVIEW','GRANTED','REJECTED','EXPIRED','REVOKED','CLOSED'),'startsAt':time,'expiresAt':time},['aiId','requirementCode','rationale','riskOwnerObjectId','state','startsAt','expiresAt'])
change('ExceptionInput',{k:v for k,v in S['Exception']['properties'].items() if k not in base and k not in ('state','decisionId')},['aiId','requirementCode','rationale','riskOwnerObjectId','startsAt','expiresAt'])
entity('CorrectiveAction',{'aiId':nullable(aiid),'findingId':nullable(uuid),'incidentId':nullable(uuid),'title':string(500),'ownerObjectId':uuid,'dueDate':day,'state':enum('OPEN','IN_PROGRESS','DONE','CANCELLED'),'priority':enum('LOW','NORMAL','HIGH','CRITICAL'),'externalReference':nullable(uri),'completionEvidenceIds':array(uuid,100)},['title','ownerObjectId','dueDate','state','priority'])
change('ActionInput',{k:v for k,v in S['CorrectiveAction']['properties'].items() if k not in base},['title','ownerObjectId','dueDate'])

entity('BillingDataset',{'name':string(200),'provider':string(100),'scope':string(2048),'basis':enum('ACTUAL','AMORTIZED'),'coveragePartitionKeys':array(string(2048),1000),'primary':{'type':'boolean'},'connectionId':uuid,'expectedCurrencies':array(string(3,pattern='^[A-Z]{3}$'),50),'enabled':{'type':'boolean'}},['name','provider','scope','basis','coveragePartitionKeys','primary','connectionId','enabled'])
change('BillingDatasetInput',{k:v for k,v in S['BillingDataset']['properties'].items() if k not in base},['name','provider','scope','basis','coveragePartitionKeys','primary','connectionId','enabled'])
entity('CostFact',{'publicationId':uuid,'nativeLineId':string(2048),'resourceId':nullable(string(2048)),'usageDate':nullable(day),'period':month,'basis':enum('ACTUAL','AMORTIZED'),'currency':string(3,pattern='^[A-Z]{3}$'),'sourceAmount':string(100,pattern=r'^-?\d+(?:\.\d{1,18})?$'),'amount':money,'roundingDelta':string(100),'rawAiId':nullable(string(200)),'environment':nullable(environment),'sourcePartition':string(2048)},['publicationId','nativeLineId','period','basis','currency','sourceAmount','amount','roundingDelta','sourcePartition'])
entity('CostAllocation',{'costFactId':uuid,'aiId':nullable(aiid),'environment':nullable(environment),'costCentre':nullable(string(200)),'currency':string(3,pattern='^[A-Z]{3}$'),'amount':money,'attribution':enum('DIRECT','SHARED','UNALLOCATED'),'reasonCode':nullable(string(100)),'ruleVersionId':nullable(uuid)},['costFactId','currency','amount','attribution'])
entity('CostPublication',{'datasetId':uuid,'period':month,'basis':enum('ACTUAL','AMORTIZED'),'asOf':time,'complete':{'type':'boolean'},'closed':{'type':'boolean'},'state':enum('STAGED','VALIDATED','PUBLISHED','PENDING_CORRECTION','SUPERSEDED','REJECTED'),'sourceManifestUri':uri,'sourceChecksums':array(string(128),10000),'registryPublicationId':uuid,'allocationRuleVersionIds':array(uuid,10000),'lineCount':{'type':'integer','minimum':0},'totals':array(obj({'currency':string(3),'sourceNormalized':money,'allocated':money,'unallocated':money,'rawNormalizationDelta':string(100)},['currency','sourceNormalized','allocated','unallocated','rawNormalizationDelta']),50),'supersedesId':nullable(uuid)},['datasetId','period','basis','asOf','complete','closed','state','sourceManifestUri','sourceChecksums','lineCount','totals'])
change('CostPublicationInput',{'datasetId':uuid,'period':month,'basis':enum('ACTUAL','AMORTIZED'),'asOf':time,'sourceManifestUri':uri,'sourceChecksums':array(string(128),10000),'expectedPartitions':array(string(2048),10000),'complete':{'type':'boolean'}},['datasetId','period','basis','asOf','sourceManifestUri','sourceChecksums','expectedPartitions','complete'])
change('CostCorrectionInput',{'confirmed':{'type':'boolean','const':True},'replacementPublicationId':uuid},['confirmed','replacementPublicationId'])
change('FinancialConfirmation',{'confirmed':{'type':'boolean','const':True},'supersedesId':uuid},['confirmed'])
entity('AllocationRule',{'scope':string(2048),'resourceId':nullable(string(2048)),'priority':enum('RESOURCE','SCOPE'),'fromPeriod':month,'toPeriodExclusive':nullable(month),'shares':array(obj({'aiId':aiid,'percentage':string(20,pattern=r'^\d{1,3}(?:\.\d{1,6})?$'),'environment':nullable(environment),'costCentre':nullable(string(200))},['aiId','percentage']),500),'active':{'type':'boolean'}},['scope','priority','fromPeriod','shares','active'])
change('AllocationRuleInput',{k:v for k,v in S['AllocationRule']['properties'].items() if k not in base},['scope','priority','fromPeriod','shares','active'])
entity('Budget',{'aiId':nullable(aiid),'scope':string(2048),'environment':nullable(environment),'period':month,'basis':enum('ACTUAL','AMORTIZED'),'currency':string(3,pattern='^[A-Z]{3}$'),'amount':money,'ownerObjectId':uuid,'approvalReference':nullable(uri)},['scope','period','basis','currency','amount','ownerObjectId'])
change('BudgetInput',{k:v for k,v in S['Budget']['properties'].items() if k not in base},['scope','period','basis','currency','amount','ownerObjectId'])
component=define('ForecastComponent',{'name':string(200),'kind':enum('TOKENS','PER_UNIT','FIXED','SHARED'),'quantity':decimal,'unit':string(100),'unitPrice':decimal,'currency':string(3),'pricingSource':string(2000),'pricingAsOf':day,'estimated':{'type':'boolean'},'allocationRuleId':nullable(uuid)},['name','kind','quantity','unit','unitPrice','currency','pricingSource','pricingAsOf','estimated'])
entity('ForecastScenario',{'aiId':aiid,'environment':nullable(environment),'period':month,'scenario':enum('BASELINE','EXPECTED','HIGH'),'basis':enum('ACTUAL','AMORTIZED'),'currency':string(3),'volumeMode':enum('EXPLICIT','USER_DERIVED'),'workloadUnit':string(100),'workloadUnits':decimal,'activeUsers':decimal,'unitsPerUser':decimal,'inputTokensPerUnit':decimal,'outputTokensPerUnit':decimal,'inputPricePerMillion':decimal,'outputPricePerMillion':decimal,'tokenPricingSource':string(2000),'pricingAsOf':day,'components':array(component,200),'budgetId':nullable(uuid),'assumptions':array(obj({'name':string(200),'value':string(2000),'unit':string(100),'source':string(2000)},['name','value']),200),'status':enum('DRAFT','PUBLISHED','SUPERSEDED')},['aiId','period','scenario','basis','currency','volumeMode','workloadUnit','components','assumptions','status'])
token_keys=['inputTokensPerUnit','outputTokensPerUnit','inputPricePerMillion','outputPricePerMillion']
for key in token_keys:S['ForecastComponent']['properties'][key]=decimal
S['ForecastComponent']['required']=[k for k in S['ForecastComponent']['required'] if k not in ('quantity','unit','unitPrice')]
S['ForecastComponent']['allOf']=[{'if':{'properties':{'kind':{'const':'TOKENS'}}},'then':{'required':token_keys},'else':{'required':['quantity','unit','unitPrice']}}]
for key in token_keys+['tokenPricingSource','pricingAsOf']:S['ForecastScenario']['properties'].pop(key,None)
S['ForecastScenario']['allOf']=[{'if':{'properties':{'volumeMode':{'const':'EXPLICIT'}}},'then':{'required':['workloadUnits']},'else':{'required':['activeUsers','unitsPerUser']}}]
change('ScenarioInput',{k:v for k,v in S['ForecastScenario']['properties'].items() if k not in base and k!='status'},['aiId','period','scenario','basis','currency','volumeMode','workloadUnit','components','assumptions'])
S['ScenarioInput']['allOf']=S['ForecastScenario']['allOf']
entity('ForecastVersion',{'scenarioId':nullable(uuid),'aiId':aiid,'period':month,'scenario':enum('BASELINE','EXPECTED','HIGH','PLATFORM'),'basis':enum('ACTUAL','AMORTIZED'),'currency':string(3),'fullPeriodForecast':nullable(money),'actualToDate':nullable(money),'remainingForecast':nullable(money),'budget':nullable(money),'variance':nullable(money),'includesMtd':{'type':'boolean'},'assumptionsVersion':string(200),'calculationVersion':string(200),'coverage':ref('Coverage'),'warnings':array(string(2000),100)},['aiId','period','scenario','basis','currency','fullPeriodForecast','actualToDate','remainingForecast','budget','variance','includesMtd','assumptionsVersion','calculationVersion','coverage','warnings'])
entity('UnitMetric',{'aiId':aiid,'period':month,'unit':string(100),'count':nullable(decimal),'estimated':{'type':'boolean'},'sourceSystem':string(100),'sourceReference':uri,'includeFailures':{'type':'boolean'},'deduplicationRule':string(1000),'coverage':ref('Coverage')},['aiId','period','unit','count','estimated','sourceSystem','includeFailures','deduplicationRule','coverage'])
change('UnitMetricInput',{k:v for k,v in S['UnitMetric']['properties'].items() if k not in base},['aiId','period','unit','count','estimated','sourceSystem','includeFailures','deduplicationRule','coverage'])
entity('CostView',{'period':nullable(month),'basis':enum('ACTUAL','AMORTIZED'),'view':enum('INCURRED','ALLOCATED'),'rows':array(ref('CostAllocation'),100),'totals':array(obj({'currency':string(3),'amount':money,'unallocated':money},['currency','amount','unallocated']),50),'publicationIds':array(uuid,1000),'complete':{'type':'boolean'},'closed':{'type':'boolean'}},['period','basis','view','rows','totals','publicationIds','complete','closed'])
entity('AuditEvent',{'aiId':nullable(aiid),'deploymentId':nullable(uuid),'eventType':string(100),'actorObjectId':nullable(uuid),'workloadId':nullable(string(500)),'sourceSystem':string(100),'sourceRecordId':nullable(string(2048)),'correlationId':string(200),'occurredAt':time,'recordedAt':time,'reason':reason,'before':values,'after':values,'evidenceIds':array(uuid,100),'previousHash':string(128),'entryHash':string(128)},['eventType','sourceSystem','correlationId','occurredAt','recordedAt','reason','evidenceIds','previousHash','entryHash'])
entity('Notification',{'aiId':nullable(aiid),'conditionId':uuid,'ruleVersion':string(100),'subject':string(300),'state':enum('UNREAD','READ','ACKNOWLEDGED','SUPPRESSED','RESOLVED'),'dueDate':nullable(day),'targetUri':uri},['conditionId','ruleVersion','subject','state','targetUri'])
entity('ExportJob',{'kind':enum('REGISTRY_CSV','REGISTRY_JSON','SYSTEM_AUDIT_ZIP','REPORTING'),'aiId':nullable(aiid),'status':enum('QUEUED','RUNNING','READY','FAILED','EXPIRED','CANCELLED'),'registryPublicationId':uuid,'snapshotIds':array(uuid,1000),'createdByObjectId':uuid,'expiresAt':nullable(time),'manifestSha256':nullable(string(64)),'downloadUri':nullable(uri)},['kind','status','createdByObjectId'])
change('ExportInput',{'kind':S['ExportJob']['properties']['kind'],'aiId':aiid,'period':month,'basis':enum('ACTUAL','AMORTIZED'),'includeRetired':{'type':'boolean'},'fieldIds':array(uuid,200),'filter':array(filter_condition,100)},['kind'])
entity('RegistryPublication',{'sequence':{'type':'integer','minimum':0},'state':enum('STAGED','COMMITTED','ABORTED'),'baseRevision':{'type':'integer','minimum':0},'schemaRevision':{'type':'integer','minimum':1},'manifestSha256':string(64),'recordVersionIds':array(uuid,20000),'fieldVersionIds':array(uuid,200),'committedAt':nullable(time)},['sequence','state','baseRevision','schemaRevision','manifestSha256'])
entity('Conversation',{'title':string(200),'participantObjectIds':array(uuid,20),'expiresAt':time},['title','participantObjectIds','expiresAt'])
entity('ChatMessage',{'conversationId':uuid,'role':enum('USER','ASSISTANT'),'content':string(20000),'status':enum('QUEUED','RUNNING','COMPLETED','FAILED','CANCELLED'),'citations':array(obj({'id':uuid,'aiId':nullable(aiid),'kind':enum('REGISTRY','EVIDENCE','SNAPSHOT','COST','FORECAST','AUDIT'),'versionId':uuid,'uri':nullable(uri),'asOf':time},['id','kind','versionId','asOf']),100),'warnings':array(string(2000),100)},['conversationId','role','content','status','citations','warnings'])
change('ChatInput',{'message':string(8000,minLength=1),'contextAiId':aiid,'contextEnvironment':environment},['message'])
entity('RetentionPolicy',{'classes':array(obj({'dataClass':string(100),'durationDays':{'type':'integer','minimum':1},'region':string(100),'legalHoldSupported':{'type':'boolean'}},['dataClass','durationDays','region']),30)},['classes'])
change('RetentionInput',{'classes':S['RetentionPolicy']['properties']['classes'],'impactPreviewId':uuid},['classes','impactPreviewId'])
entity('LegalHold',{'scope':string(2000),'dataClasses':array(string(100),30),'reason':reason,'active':{'type':'boolean'},'reviewDate':day},['scope','dataClasses','reason','active','reviewDate'])
change('LegalHoldInput',{'scope':string(2000),'dataClasses':array(string(100),30),'reviewDate':day},['scope','dataClasses','reviewDate'])
entity('Configuration',{'displayTimeZone':string(100),'locale':string(30),'governanceStore':enum('DATAVERSE','POSTGRESQL'),'defaultReviewDays':{'type':'integer','minimum':1},'schemaRevision':{'type':'integer','minimum':1},'registryRevision':{'type':'integer','minimum':0},'retentionPolicyId':uuid,'modelConfigured':{'type':'boolean'}},['displayTimeZone','locale','governanceStore','schemaRevision','registryRevision','modelConfigured'])
change('ConfigurationInput',{'displayTimeZone':string(100),'locale':string(30),'defaultReviewDays':{'type':'integer','minimum':1}},[])
define('Me',{'tenantId':uuid,'objectId':uuid,'workspaceId':uuid,'displayName':string(500),'permissions':array(string(100),1000),'recordScope':string(2000),'fieldPolicyVersion':string(200)},['tenantId','objectId','workspaceId','permissions','recordScope','fieldPolicyVersion'])
define('Health',{'status':enum('OK','DEGRADED','UNAVAILABLE'),'checkedAt':time},['status','checkedAt'])
entity('PortfolioSummary',{'countsByType':obj({'AI_SYSTEM':{'type':'integer','minimum':0},'AI_TOOL':{'type':'integer','minimum':0},'SHARED_AI_SERVICE':{'type':'integer','minimum':0}},['AI_SYSTEM','AI_TOOL','SHARED_AI_SERVICE']),'attentionCount':{'type':'integer','minimum':0},'environmentCounts':obj({'DEV':{'type':'integer'},'TEST':{'type':'integer'},'PROD':{'type':'integer'}},[]),'coverage':ref('Coverage'),'finance':array(obj({'period':nullable(month),'basis':enum('ACTUAL','AMORTIZED'),'currency':string(3),'amount':money,'closed':{'type':'boolean'}},['period','basis','currency','amount','closed']),50)},['countsByType','attentionCount','environmentCounts','coverage','finance'])

# Typed response envelopes are concrete per returned entity.
for name in list(S):
 if name in ('Money','Decimal','Month','AiId','CustomValue','Problem','ResponseMeta','Page') or name.endswith(('Input','Patch','Create')): continue
 S[name+'Response']=obj({'data':ref(name),'meta':ref('ResponseMeta')},['data','meta'])
 S[name+'ListResponse']=obj({'data':array(ref(name),100),'page':ref('Page'),'meta':ref('ResponseMeta')},['data','page','meta'])

P={}
def param(name,schema,required=False,location='query',description=None):
 out={'name':name,'in':location,'required':required,'schema':schema}
 if description:out['description']=description
 return out
common_query=[param('limit',{'type':'integer','minimum':1,'maximum':100,'default':25}),param('cursor',string(4000)),param('asOf',time)]
filters=[param('aiId',aiid),param('environment',environment),param('period',month),param('status',string(100)),param('recordType',record_type)]
ops=[]
def operation(path,method,oid,summary,permission,out,body=None,list_result=False,async_result=False,precondition=False,idempotent=False,multipart=False,query=None,public=False,description=None):
 params=[]
 import re
 for name in re.findall(r'{([^}]+)}',path):params.append(param(name,aiid if name=='aiId' else uuid,True,'path'))
 if method=='get' and list_result:params.extend(common_query+filters)
 if query:params.extend(query)
 if precondition:params.append(param('If-Match',string(40,pattern=r'^"r[1-9][0-9]*"$'),True,'header','Strong revision precondition.'))
 if idempotent:params.append(param('Idempotency-Key',string(80,minLength=8),True,'header','Scoped replay key, retained seven days by default.'))
 code='202' if async_result else '201' if method=='post' and idempotent and body and not async_result else '200'
 schema=ref('JobAcceptedResponse') if async_result else ref(out+('ListResponse' if list_result else 'Response'))
 if out=='Health':schema=ref('Health')
 responses={code:{'description':'Job accepted' if async_result else 'Successful result','headers':{'ETag':{'description':'Strong revision where applicable','schema':string(40)}},'content':{'application/json':{'schema':schema}}}}
 for status in [400,401,403,404,409,413,422,428,429,503]:responses[str(status)]={'description':{400:'Malformed request',401:'Authentication required',403:'Action forbidden',404:'Unknown or inaccessible resource',409:'Revision, state or idempotency conflict',413:'Limit exceeded',422:'Validation failed',428:'Required revision absent',429:'Throttled',503:'Dependency unavailable'}[status],'content':{'application/problem+json':{'schema':ref('Problem')}}}
 op={'operationId':oid,'summary':summary,'tags':[path.strip('/').split('/')[0]],'security':[] if public else [{'entraBearer':[]}],'x-required-permission':permission,'parameters':params,'responses':responses}
 if body:op['requestBody']={'required':True,'content':{'multipart/form-data' if multipart else 'application/json':{'schema':ref(body)}}}
 if description:op['description']=description
 P.setdefault(path,{})[method]=op;ops.append((oid,method.upper(),path,permission,body,out,async_result,precondition))

def read(path,oid,out,permission='registry.read',list_result=False,query=None):operation(path,'get',oid,'Read '+out,permission,out,list_result=list_result,query=query)
def create(path,oid,body,out,permission,async_result=False):operation(path,'post',oid,'Create or submit '+out,permission,out,body=body,idempotent=True,async_result=async_result)
def patch(path,oid,body,out,permission):operation(path,'patch',oid,'Update '+out,permission,out,body=body,precondition=True)
def action(path,oid,body,out,permission,async_result=False):operation(path,'post',oid,'Perform '+oid,permission,out,body=body,precondition=True,idempotent=True,async_result=async_result)
change('ReasonInput',{},[])
read('/me','getMe','Me','session.read')
read('/configuration','getConfiguration','Configuration','configuration.read')
patch('/configuration','updateConfiguration','ConfigurationInput','Configuration','configuration.manage')
read('/portfolio','getPortfolio','PortfolioSummary',query=[param('period',month),param('basis',enum('ACTUAL','AMORTIZED')),param('view',enum('INCURRED','ALLOCATED')),param('includeRetired',{'type':'boolean'})])
read('/registry/records','listRegistry','RegistryRecord',list_result=True,query=[param('search',string(200)),param('includeRetired',{'type':'boolean'}),param('viewId',uuid)])
create('/registry/records','createRecord','RecordCreate','RegistryRecord','registry.create')
read('/registry/records/{aiId}','getRecord','RegistryRecord')
patch('/registry/records/{aiId}','updateRecord','RecordPatch','RegistryRecord','registry.edit')
create('/registry/bulk-edits','bulkEditRecords','BulkEditInput','CollectionRun','registry.edit',True)
action('/registry/records/{aiId}/transitions','transitionRecord','TransitionInput','RegistryRecord','registry.transition')
action('/registry/records/{aiId}/pause','pauseRecord','PauseInput','RegistryRecord','registry.transition')
action('/registry/records/{aiId}/restore','restoreRecord','ReasonInput','RegistryRecord','registry.transition')
action('/registry/records/{aiId}/type-conversion-preview','previewRecordType','TypeConversionInput','PreviewResult','schema.manage')
action('/registry/records/{aiId}/type-conversion-commit','commitRecordType','CommitPreviewInput','RegistryRecord','schema.manage')
read('/registry/records/{aiId}/ownership','listOwnership','OwnershipAssignment',list_result=True)
create('/registry/records/{aiId}/ownership','assignOwnership','OwnershipInput','OwnershipAssignment','ownership.manage')
patch('/ownership/{id}','updateOwnership','OwnershipInput','OwnershipAssignment','ownership.manage')
read('/relationships','listRelationships','RegistryRelationship',list_result=True)
create('/relationships','createRelationship','RelationshipInput','RegistryRelationship','mapping.manage')
action('/relationships/{id}/deactivate','deactivateRelationship','ReasonInput','RegistryRelationship','mapping.manage')
read('/fields','listFields','FieldDefinition','schema.read',True)
create('/fields','createField','FieldCreate','FieldDefinition','schema.manage')
patch('/fields/{id}','updateField','FieldPatch','FieldDefinition','schema.manage')
for a in ['archive','restore']:action('/fields/{id}/'+a,a+'Field','ReasonInput','FieldDefinition','schema.manage')
action('/fields/{id}/conversion-preview','previewFieldConversion','FieldConversionInput','PreviewResult','schema.manage')
action('/fields/{id}/conversion-commit','commitFieldConversion','CommitPreviewInput','FieldDefinition','schema.manage',True)
read('/views','listViews','SavedView','registry.read',True)
create('/views','createView','SavedViewInput','SavedView','view.manage')
patch('/views/{id}','updateView','SavedViewInput','SavedView','view.manage')
action('/views/{id}/archive','archiveView','ReasonInput','SavedView','view.manage')
operation('/imports','post','uploadImport','Upload a CSV for private staging','import.manage','ImportBatch',body='ImportUpload',idempotent=True,multipart=True)
read('/imports/{id}','getImport','ImportBatch','import.manage')
action('/imports/{id}/preview','previewImport','ImportPreviewInput','PreviewResult','import.manage',True)
action('/imports/{id}/commit','commitImport','CommitPreviewInput','ImportBatch','import.manage',True)
action('/imports/{id}/discard','discardImport','ReasonInput','ImportBatch','import.manage')
read('/import-profiles','listImportProfiles','MappingProfile','import.manage',True)
create('/import-profiles','createImportProfile','ProfileInput','MappingProfile','import.manage')
patch('/import-profiles/{id}','updateImportProfile','ProfileInput','MappingProfile','import.manage')
read('/deployments','listDeployments','Deployment',list_result=True)
create('/deployments','createDeployment','DeploymentInput','Deployment','deployment.manage')
read('/deployments/{id}','getDeployment','Deployment')
patch('/deployments/{id}','updateDeclaredDeployment','DeploymentInput','Deployment','deployment.manage')
read('/assets','listAssets','TechnicalAsset','evidence.read',True)
read('/assets/{id}','getAsset','TechnicalAsset','evidence.read')
read('/mappings','listMappings','SourceMapping','mapping.read',True)
create('/mappings','createMapping','MappingInput','SourceMapping','mapping.manage')
patch('/mappings/{id}','updateMapping','MappingInput','SourceMapping','mapping.manage')
action('/mappings/{id}/deactivate','deactivateMapping','ReasonInput','SourceMapping','mapping.manage')
read('/connections','listConnections','Connection','connection.manage',True)
create('/connections','createConnection','ConnectionInput','Connection','connection.manage')
read('/connections/{id}','getConnection','Connection','connection.manage')
patch('/connections/{id}','updateConnection','ConnectionInput','Connection','connection.manage')
action('/connections/{id}/test','testConnection','ReasonInput','CollectionRun','connection.manage',True)
action('/connections/{id}/collect','collectConnection','ReasonInput','CollectionRun','collection.trigger',True)
read('/connections/{id}/capabilities','getCapabilities','CapabilityProfile','connection.manage')
read('/runs','listRuns','CollectionRun','operations.manage',True)
read('/jobs/{id}','getOwnedJob','CollectionRun','job.read_own')
action('/jobs/{id}/cancel','cancelOwnedJob','ReasonInput','CollectionRun','job.cancel_own',True)
read('/runs/{id}','getRun','CollectionRun','operations.manage')
for a in ['cancel','retry']:action('/runs/{id}/'+a,a+'Run','ReasonInput','CollectionRun','operations.manage',True)
read('/registry/records/{aiId}/access','getAccess','AccessSnapshot','access.read',query=[param('environment',environment),param('principalType',enum('USER','GROUP','SERVICE_PRINCIPAL','MANAGED_IDENTITY')),param('asOf',time)])
read('/access-reviews','listAccessReviews','AccessReview','access.review',True)
create('/access-reviews','createAccessReview','AccessReviewInput','AccessReview','access.review')
read('/access-reviews/{id}','getAccessReview','AccessReview','access.review')
patch('/access-reviews/{id}/dispositions','recordAccessDispositions','AccessDispositionInput','AccessReview','access.review')
action('/access-reviews/{id}/complete','completeAccessReview','ReasonInput','AccessReview','access.review')
read('/registry/records/{aiId}/operations','getOperations','OperationsView','operations.read',query=[param('from',time,True),param('to',time,True),param('environment',environment)])
for path,ename,input_name,perm in [('/evidence','EvidenceReference','EvidenceInput','evidence.manage'),('/assessments','Assessment','AssessmentInput','assessment.manage'),('/risks','Risk','RiskInput','risk.manage'),('/controls','Control','ControlInput','control.manage'),('/incidents','IncidentReference','IncidentInput','incident.manage'),('/actions','CorrectiveAction','ActionInput','action.manage')]:
 read(path,'list'+ename,ename,perm.replace('manage','read'),True)
 create(path,'create'+ename,input_name,ename,perm)
 read(path+'/{id}','get'+ename,ename,perm.replace('manage','read'))
 patch(path+'/{id}','update'+ename,input_name,ename,perm)
action('/evidence/{id}/verify','verifyEvidence','ReasonInput','EvidenceReference','evidence.manage',True)
action('/assessments/{id}/complete','completeAssessment','ReasonInput','Assessment','assessment.manage')
action('/risks/{id}/accept','acceptRisk','ReviewInput','Decision','risk.accept')
read('/reviews','listReviews','Decision','decision.read',True)
create('/reviews','createReview','ReviewInput','Decision','decision.request')
read('/reviews/{id}','getReview','Decision','decision.read')
action('/reviews/{id}/submit','submitReview','ReasonInput','Decision','decision.request')
action('/reviews/{id}/decide','decideReview','DecisionInput','Decision','decision.approve')
action('/reviews/{id}/withdraw','withdrawReview','ReasonInput','Decision','decision.request')
read('/readiness/{aiId}','getReadiness','ReadinessResult','registry.read',query=[param('deploymentId',uuid),param('policyVersion',string(200))])
read('/findings','listFindings','Finding','finding.read',True)
read('/findings/{id}','getFinding','Finding','finding.read')
patch('/findings/{id}','updateFinding','FindingUpdate','Finding','finding.manage')
read('/exceptions','listExceptions','Exception','exception.read',True)
create('/exceptions','requestException','ExceptionInput','Exception','exception.request')
read('/exceptions/{id}','getException','Exception','exception.read')
action('/exceptions/{id}/decide','decideException','DecisionInput','Exception','exception.approve')
action('/exceptions/{id}/revoke','revokeException','ReasonInput','Exception','exception.approve')
read('/billing/datasets','listBillingDatasets','BillingDataset','finance.manage',True)
create('/billing/datasets','createBillingDataset','BillingDatasetInput','BillingDataset','finance.manage')
patch('/billing/datasets/{id}','updateBillingDataset','BillingDatasetInput','BillingDataset','finance.manage')
read('/billing/publications','listCostPublications','CostPublication','finance.read',True)
create('/billing/publications','ingestCostPublication','CostPublicationInput','CostPublication','finance.collect',True)
read('/billing/publications/{id}','getCostPublication','CostPublication','finance.read')
action('/billing/publications/{id}/close','closeCostPeriod','FinancialConfirmation','CostPublication','finance.close')
action('/billing/publications/{id}/correct','correctCostPeriod','CostCorrectionInput','CostPublication','finance.close',True)
read('/costs','getCosts','CostView','finance.read',query=[param('aiId',aiid),param('period',month),param('basis',enum('ACTUAL','AMORTIZED')),param('view',enum('INCURRED','ALLOCATED')),param('environment',environment)])
read('/billing/allocations','listCostAllocations','CostAllocation','finance.read',True)
for path,ename,input_name,perm in [('/allocation-rules','AllocationRule','AllocationRuleInput','finance.allocate'),('/budgets','Budget','BudgetInput','finance.budget'),('/forecast-scenarios','ForecastScenario','ScenarioInput','finance.forecast')]:
 read(path,'list'+ename,ename,'finance.read',True)
 create(path,'create'+ename,input_name,ename,perm)
 read(path+'/{id}','get'+ename,ename,'finance.read')
 patch(path+'/{id}','update'+ename,input_name,ename,perm)
action('/allocation-rules/{id}/recalculate','recalculateAllocations','ReasonInput','CostPublication','finance.allocate',True)
action('/forecast-scenarios/{id}/calculate','calculateForecast','ReasonInput','ForecastVersion','finance.forecast',True)
action('/forecast-scenarios/{id}/publish','publishForecast','ReasonInput','ForecastVersion','finance.forecast')
read('/forecasts','listForecasts','ForecastVersion','finance.read',True)
read('/forecasts/{id}','getForecast','ForecastVersion','finance.read')
read('/unit-metrics','listUnitMetrics','UnitMetric','finance.read',True)
create('/unit-metrics','createUnitMetric','UnitMetricInput','UnitMetric','finance.forecast')
read('/audit','listAuditEvents','AuditEvent','audit.read',True)
read('/notifications','listNotifications','Notification','notification.read',True)
action('/notifications/{id}/acknowledge','acknowledgeNotification','ReasonInput','Notification','notification.read')
create('/exports','createExport','ExportInput','ExportJob','export.create',True)
read('/exports/{id}','getExport','ExportJob','export.read')
operation('/exports/{id}/download','get','downloadExport','Download a currently authorized unexpired export','export.read','ExportJob')
read('/retention','getRetention','RetentionPolicy','retention.manage')
patch('/retention','updateRetention','RetentionInput','RetentionPolicy','retention.manage')
read('/legal-holds','listLegalHolds','LegalHold','retention.manage',True)
create('/legal-holds','createLegalHold','LegalHoldInput','LegalHold','retention.manage')
action('/legal-holds/{id}/release','releaseLegalHold','ReasonInput','LegalHold','retention.manage')
read('/reporting/definitions','listReportingDefinitions','SavedView','reporting.read',True)
read('/reporting/datasets/{id}','getReportingDataset','PortfolioSummary','reporting.read')
read('/chat/conversations','listConversations','Conversation','chat.use',True)
change('ConversationInput',{'title':string(200)},['title'])
create('/chat/conversations','createConversation','ConversationInput','Conversation','chat.use')
read('/chat/conversations/{id}','getConversation','Conversation','chat.use')
create('/chat/conversations/{id}/messages','sendChatMessage','ChatInput','ChatMessage','chat.use',True)
read('/chat/messages/{id}','getChatMessage','ChatMessage','chat.use')
action('/chat/messages/{id}/cancel','cancelChatMessage','ReasonInput','ChatMessage','chat.use',True)
operation('/health/live','get','getLiveness','Minimal process liveness','public','Health',public=True)
operation('/health/ready','get','getReadinessHealth','Minimal readiness without sensitive dependency detail','public','Health',public=True)
# These paths are outside the /api/v1 server base.
for path in ['/health/live','/health/ready']:P[path]['get']['servers']=[{'url':'https://aigo.example.org'}]

# Ensure envelopes for definitions added after the initial generation pass.
for name in ['ReasonInput','ConversationInput']:
 pass
# Exports are binary, not a JSON envelope.
P['/exports/{id}/download']['get']['responses']['200']['content']={'application/zip':{'schema':{'type':'string','format':'binary'}},'text/csv':{'schema':{'type':'string'}},'application/json':{'schema':{'type':'object','additionalProperties':True}}}
P['/registry/records']['get']['parameters'].extend([param('fieldFilters',string(16000),description='Encoded typed conditions using immutable field IDs; validated by FilterCondition.'),param('sort',string(2000))])
# Registry detail read has historical context as well as current authorization.
P['/registry/records/{aiId}']['get']['parameters'].append(param('asOf',time))
P['/portfolio']['get']['parameters'].append(param('recordTypes',array(record_type,3)))
P['/registry/records']['get']['parameters'].append(param('recordTypes',array(record_type,3)))
P['/evidence']['get']['parameters'].append(param('category',string(100)))
P['/findings']['get']['parameters'].append(param('severity',enum('INFO','LOW','MEDIUM','HIGH','CRITICAL')))
P['/forecasts']['get']['parameters'].append(param('scenario',enum('BASELINE','EXPECTED','HIGH','PLATFORM')))
P['/audit']['get']['parameters'].extend([param('from',time),param('to',time)])
# Public MCP metadata and protocol surface use root server override.
S['JsonRpcRequest']=obj({'jsonrpc':{'type':'string','const':'2.0'},'id':{'anyOf':[string(100),{'type':'integer'}]},'method':string(200),'params':{'type':'object','additionalProperties':True}},['jsonrpc','method'])
P['/mcp']={'post':{'operationId':'handleMcp','summary':'Authenticated read-only MCP JSON-RPC','servers':[{'url':'https://aigo.example.org'}],'security':[{'entraBearer':[]}],'x-required-permission':'mcp.read','requestBody':{'required':True,'content':{'application/json':{'schema':ref('JsonRpcRequest')}}},'responses':{'200':{'description':'JSON-RPC response; tool definitions in mcp-tools.json','content':{'application/json':{'schema':{'type':'object','additionalProperties':True}}}},'202':{'description':'Accepted protocol notification'},'401':{'description':'Audience-bound authentication required'},'403':{'description':'Origin or permission refused'}}},'get':{'operationId':'mcpStandaloneStream','summary':'No standalone stream for stateless profile','servers':[{'url':'https://aigo.example.org'}],'security':[{'entraBearer':[]}],'responses':{'405':{'description':'Standalone SSE stream not offered'}}},'delete':{'operationId':'mcpStatelessDelete','summary':'No MCP session to terminate','servers':[{'url':'https://aigo.example.org'}],'security':[{'entraBearer':[]}],'responses':{'405':{'description':'Stateless endpoint'}}}}
P['/.well-known/oauth-protected-resource/mcp']={'get':{'operationId':'getMcpProtectedResourceMetadata','summary':'Public MCP resource authorization discovery','servers':[{'url':'https://aigo.example.org'}],'security':[],'responses':{'200':{'description':'Deployment-specific protected resource metadata','content':{'application/json':{'schema':obj({'resource':uri,'authorization_servers':array(uri,10),'scopes_supported':array(string(100),100)},['resource','authorization_servers'])}}}}}}
P['/mcp']['get']['x-required-permission']='mcp.read'
P['/mcp']['delete']['x-required-permission']='mcp.read'
P['/.well-known/oauth-protected-resource/mcp']['get']['x-required-permission']='public'
api={'openapi':'3.1.0','info':{'title':'AIGO Core target API','version':'1.0.0','description':'Normative target contract for the complete RFP scope; not an inventory of implemented routes. Workspace, record and field authorization apply to every business operation. See FUNCTIONAL_SPEC.md and data-dictionary.json.'},'servers':[{'url':'https://aigo.example.org/api/v1'}],'security':[{'entraBearer':[]}],'paths':P,'components':{'securitySchemes':{'entraBearer':{'type':'http','scheme':'bearer','bearerFormat':'JWT','description':'Entra-issued audience-bound Core access token; browser sessions may use the qualified BFF/cookie adapter.'}},'schemas':S}}
(HERE/'openapi.json').write_text(json.dumps(api,ensure_ascii=False,indent=2)+'\n')
entity_names=['RegistryRecord','FieldDefinition','MappingProfile','ImportBatch','RegistryPublication','OwnershipAssignment','RegistryRelationship','Deployment','TechnicalAsset','SourceMapping','Connection','CapabilityProfile','CollectionRun','ObservationSnapshot','AccessSnapshot','AccessEntitlement','AccessReview','Assessment','Risk','Control','EvidenceReference','Decision','Finding','IncidentReference','Exception','CorrectiveAction','BillingDataset','CostPublication','CostFact','CostAllocation','AllocationRule','Budget','ForecastScenario','ForecastVersion','UnitMetric','AuditEvent','Notification','ExportJob','RetentionPolicy','LegalHold','Conversation','ChatMessage']
dictionary={'contract':'AIGO Core logical data dictionary','revision':'2026-11-28','rules':{'childParentImmutability':'A PATCH body aiId/connectionId/datasetId must match the existing child parent; use an explicit reviewed reassociation where supported.','forecastComponents':'TOKENS: workload volume times per-unit input/output tokens and prices per million. PER_UNIT: volume times quantity-per-workload-unit times unitPrice. FIXED/SHARED: period quantity times unitPrice. Do not add a second top-level token component.','workspace':'Identity-derived, never trusted from a request body','timestamps':'UTC ISO 8601; calendar dates/periods remain separate','money':'Lossless source decimals; reporting/allocation six-place strings; raw normalization delta retained','decimals':'Up to 12 fractional places for quantities/prices; source amount retains up to 18','customFields':'FieldDefinition IDs and option IDs immutable; validate CustomValue against the active field schema','publication':'Expose only committed logical publications; see DAT-008','authorities':{'governance':'Dataverse baseline or approved PostgreSQL alternative, one writer/master','observations':'Provider snapshots in approved observation store','financialFacts':'Versioned source billing dataset; allocations and scenarios separately versioned'}},'entities':{name:{'schema':S[name],'mutability':'append-only after publication' if name in ['ObservationSnapshot','CostFact','CostAllocation','ForecastVersion','AuditEvent'] else 'revisioned; historical versions preserved','authority':'provider observation' if name in ['TechnicalAsset','ObservationSnapshot','AccessSnapshot','AccessEntitlement','CostFact'] else 'application governance/calculation'} for name in entity_names}}
(HERE/'data-dictionary.json').write_text(json.dumps(dictionary,ensure_ascii=False,indent=2)+'\n')

# MCP schemas are deliberately smaller and strict; no arbitrary write/query escape hatch.
common={'aiId':aiid,'environment':environment,'asOf':time,'cursor':string(4000),'limit':{'type':'integer','minimum':1,'maximum':100,'default':25}}
tools=[]
def tool(name,description,properties,required,out,list_result=False,operation_id=None):
 output=S[out+('ListResponse' if list_result else 'Response')]
 # Use standalone shared schema definitions so tools are machine-readable without the API document.
 tools.append({'name':name,'description':description,'inputSchema':obj(properties,required),'outputSchema':{'$ref':'#/$defs/'+out+('ListResponse' if list_result else 'Response')},'annotations':{'readOnlyHint':True,'destructiveHint':False,'idempotentHint':True,'openWorldHint':False},'x-api-operation':operation_id,'x-argument-map':({'query':'search','fieldFilters':'fieldFilters','recordTypes':'recordTypes'} if name=='search_registry' else {}),'x-argument-encoding':({'fieldFilters':'JSON-serialize the typed condition array into the REST fieldFilters parameter'} if name=='search_registry' else {}),'x-authorization':'Current actor workspace/record/field policy; caller-supplied actor/scope escalation is not accepted.'})
tool('search_registry','Search authorized registry records and typed fields; includes explicit pagination and coverage.',{'query':string(200),'recordTypes':array(record_type,3),'includeRetired':{'type':'boolean'},'fieldFilters':array(filter_condition,100),'cursor':common['cursor'],'limit':common['limit']},[],'RegistryRecord',True,'listRegistry')
tool('get_portfolio','Read authorized counts, attention and financial context without treating unknown coverage as zero.',{'recordTypes':array(record_type,3),'period':month,'basis':enum('ACTUAL','AMORTIZED'),'includeRetired':{'type':'boolean'}},[],'PortfolioSummary',False,'getPortfolio')
tool('get_record','Read one authorized registry entity and its declared information.',{k:common[k] for k in ['aiId','asOf']},['aiId'],'RegistryRecord',False,'getRecord')
tool('get_deployments','Read deployments across explicitly supported environments with source provenance.',{k:common[k] for k in ['aiId','environment','asOf','cursor','limit']},['aiId'],'Deployment',True,'listDeployments')
tool('get_access','Read observed access and coverage; eligibility or unknown data-plane access is not current verified access.',{k:common[k] for k in ['aiId','environment','asOf']},['aiId'],'AccessSnapshot',False,'getAccess')
tool('get_operations','Read permitted operational summaries and log references for a bounded interval.',{'aiId':aiid,'environment':environment,'from':time,'to':time},['aiId','from','to'],'OperationsView',False,'getOperations')
tool('get_evidence','Read permitted evidence references and availability, not unrestricted source bodies.',{'aiId':aiid,'category':string(100),'cursor':common['cursor'],'limit':common['limit']},['aiId'],'EvidenceReference',True,'listEvidenceReference')
tool('get_costs','Read exact costs for an explicit period/basis/view; source currency and unallocated coverage remain visible.',{'aiId':aiid,'period':month,'basis':enum('ACTUAL','AMORTIZED'),'view':enum('INCURRED','ALLOCATED'),'environment':environment},['period','basis','view'],'CostView',False,'getCosts')
tool('get_forecast','Read saved forecast versions and assumptions; never creates or publishes a scenario.',{'aiId':aiid,'period':month,'scenario':enum('BASELINE','EXPECTED','HIGH','PLATFORM'),'cursor':common['cursor'],'limit':common['limit']},['aiId','period'],'ForecastVersion',True,'listForecasts')
tool('get_findings','Read authorized discrepancies and review/exception state.',{'aiId':aiid,'status':string(100),'severity':enum('INFO','LOW','MEDIUM','HIGH','CRITICAL'),'cursor':common['cursor'],'limit':common['limit']},[],'Finding',True,'listFindings')
tool('get_history','Read permitted audit chronology for one permanent AI ID.',{'aiId':aiid,'from':time,'to':time,'cursor':common['cursor'],'limit':common['limit']},['aiId'],'AuditEvent',True,'listAuditEvents')
def to_defs(value):
 if isinstance(value,dict):return {k:(v.replace('#/components/schemas/','#/$defs/') if k=='$ref' else to_defs(v)) for k,v in value.items()}
 if isinstance(value,list):return [to_defs(x) for x in value]
 return value
def standalone(schema):
 schema=to_defs(schema)
 definitions={}
 def collect(value):
  if isinstance(value,dict):
   if '$ref' in value:
    name=value['$ref'].split('/')[-1]
    if name not in definitions:
     definitions[name]=to_defs(S[name])
     collect(definitions[name])
   for child in value.values():collect(child)
  elif isinstance(value,list):
   for child in value:collect(child)
 collect(schema)
 if definitions:schema={**schema,'$defs':definitions}
 return schema
for entry in tools:
 entry['inputSchema']=standalone(entry['inputSchema'])
 entry['outputSchema']=standalone(entry['outputSchema'])
mcp={'name':'AIGO Core read-only tools','protocolProfile':'2025-11-25','endpoint':'/mcp','transport':'Streamable HTTP stateless JSON responses','authentication':'Audience-bound authenticated delegated actor; discovery/client registration qualified under D-06','limits':{'maxRowsPerCall':100,'maxSerializedResultBytes':65536,'maxIterations':8,'maxToolCallsPerIteration':10},'tools':tools}
(HERE/'mcp-tools.json').write_text(json.dumps(to_defs(mcp),ensure_ascii=False,indent=2)+'\n')
# Human-readable operation inventory, generated from the same operation records.
lines=['# Target REST operation inventory','','These operations describe the complete target, not the current fork. Permissions also require current workspace/record/field scope. Strong If-Match and idempotency semantics are defined in the functional specification.','','| Operation | Permission | Input | Result | Revision |','| --- | --- | --- | --- | --- |']
for oid,method,path,perm,body,out,asynchronous,pre in ops:lines.append(f'| `{method} {path}` | `{perm}` | {body or "—"} | {"202 job → " if asynchronous else ""}{out} | {"If-Match" if pre else "—"} |')
lines+=['','MCP and public metadata/health exceptions are additionally declared in `openapi.json`.']
(HERE/'API_OPERATIONS.md').write_text('\n'.join(lines)+'\n')
print(f'Generated {len(P)} API paths, {sum(len(v) for v in P.values())} operations, {len(S)} schemas, {len(entity_names)} dictionary entities and {len(tools)} MCP tools.')
