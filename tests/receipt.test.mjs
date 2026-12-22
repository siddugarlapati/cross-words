import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sendAssessmentReceipt } from '../api/_receiptPolicy.ts'

const id='91f6b72a-e6f5-4a94-a784-a3d51d24b598'
const cfg={enabled:true,facultyDomains:['faculty.example'],studentDomains:['students.example']}
const request={responseId:id}
function setup(overrides={}){
 const sends=[],calls={auth:0,lookup:0}
 const deps={
  authenticate:async()=>{calls.auth++;return {id:'faculty-1',email:'teacher@faculty.example',verified:true}},
  findReceipt:async()=>{calls.lookup++;return {id,assessmentId:'ABC1',ownerId:'faculty-1',studentEmail:'learner@students.example'}},
  send:async m=>{sends.push(m);return true},
  ...overrides
 }
 return {deps,sends,calls}
}
const run=(deps,body=request,config=cfg,token='Bearer synthetic-token',method='POST')=>sendAssessmentReceipt(method,token,body,config,deps)

test('disabled and malformed requests do not contact provider',async()=>{
 const {deps,calls,sends}=setup()
 for(const [status,promise] of [[503,run(deps,request,{...cfg,enabled:false})],[401,run(deps,request,cfg,'')],[405,run(deps,request,cfg,'Bearer t','GET')],[400,run(deps,{responseId:id,to:'other@example.com'})],[400,run(deps,{responseId:'no'})]]) assert.equal((await promise).status,status)
 assert.deepEqual(calls,{auth:0,lookup:0}); assert.equal(sends.length,0)
})
test('verified faculty receives minimal receipt; retries use same idempotency key',async()=>{
 const {deps,sends}=setup()
 assert.equal((await run(deps)).status,200)
 assert.equal((await run(deps)).status,200)
 assert.equal(sends[0].to,'learner@students.example')
 assert.equal(sends[0].idempotencyKey,sends[1].idempotencyKey)
 assert.ok(!sends[0].text.includes('learner@'))
 assert.ok(sends[0].text.includes('does not certify any grade'))
})
test('different owner cannot send or enumerate response',async()=>{
 const {deps,sends}=setup({findReceipt:async()=>({id,ownerId:'other',assessmentId:'ABC',studentEmail:'learner@students.example'})})
 assert.equal((await run(deps)).status,404);assert.equal(sends.length,0)
})
test('unverified or external faculty is rejected',async()=>{
 for(const user of [{id:'faculty-1',email:'teacher@faculty.example',verified:false},{id:'faculty-1',email:'teacher@other.example',verified:true}]){
 const {deps,sends}=setup({authenticate:async()=>user})
 assert.ok([401,403].includes((await run(deps)).status));assert.equal(sends.length,0)
 }
})
test('recipient allowlist rejects arbitrary, injection and lookalike addresses',async()=>{
 for(const studentEmail of ['x@other.example','x@students.example.evil.test','x@students.example\r\nCc: outsider@example.net',null]){
 const {deps,sends}=setup({findReceipt:async()=>({id,ownerId:'faculty-1',assessmentId:'ABC',studentEmail})})
 assert.equal((await run(deps)).status,422);assert.equal(sends.length,0)
 }
})
test('provider failure does not report successful send',async()=>{
 const {deps}=setup({send:async()=>false})
 assert.equal((await run(deps)).status,502)
})
