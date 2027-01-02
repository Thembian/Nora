const INITIAL_CASES = [
  {
    id:'DSP-2026-8402', uc:'UC2', title:'Unauthorized Card Txn (No Auto-Block)',
    rawId:'CRM-8402', segment:'Retail', channel:'Web Form', lang:'ES',
    reason:'Unauthorized Card Transaction', amount:95, crmCriticality:'Medium', customerWordingUrgency:'Standard',
    sentiment:'Frustrated', aiLegalReview:'Clear', reputationalRisk:'Low',
    legalRisk:'Low', legalTrigger:null, evidenceComplete:true, missingEvidence:[],
    recordConflict:false, cardAction:'provide_block_links', version:1, parentId:null, children:[],
    crmVerified:true, sysVerified:true, status:'open', queue:'L1',
    slaMinsLeft:42, slaTotalMins:120, claimedBy:null,
    transactions:[
      { id:'TXN-90241', date:'Dec 14, 2026', source:'Card Solution', description:'ElectroShop Online', amount:95, status:'Posted' }
    ],
    msg:'No reconozco un cargo de $95.00 en mi tarjeta de dÃ©bito realizado ayer en "ElectroShop Online". Â¿Pueden bloquear mi tarjeta y revisar el cargo?',
    draft:'Estimado/a titular (Ref: DSP-2026-8402),\n\nHemos recibido su disputa por el cargo no reconocido de $95.00 en su tarjeta.\n\nPara proteger su cuenta de inmediato, por favor bloquee su tarjeta utilizando cualquiera de estos canales oficiales:\nâ€¢ Banca en LÃ­nea: https://netbank.northbridge.example/cards/block\nâ€¢ Banca TelefÃ³nica 24/7: +1-800-555-0199\n\nNuestro equipo ya estÃ¡ procesando su solicitud de reembolso.\n\nAtentamente,\nEquipo de Disputas Northbridge',
    rating:null
  },
  {
    id:'DSP-2026-8403', uc:'UC3', title:'Record Conflict & Missing Evidence',
    rawId:'CRM-8403', segment:'Retail', channel:'Chat', lang:'EN',
    reason:'ATM Cash Not Dispensed', amount:140, crmCriticality:'Low', customerWordingUrgency:'Standard',
    sentiment:'Frustrated', aiLegalReview:'Clear', reputationalRisk:'Low',
    legalRisk:'Low', legalTrigger:null, evidenceComplete:false, missingEvidence:['ATM Withdrawal Receipt'],
    recordConflict:true, cardAction:null, version:1, parentId:null, children:[],
    crmVerified:true, sysVerified:true, status:'awaiting_customer', queue:'L1',
    slaMinsLeft:0, slaTotalMins:4320, claimedBy:null,
    transactions:[],
    msg:'I tried to withdraw $140 at the Downtown Branch ATM yesterday. The machine errored out and gave me zero cash, but my balance went down by $140. I threw away the receipt.',
    draft:'Dear Cardholder (Ref: DSP-2026-8403),\n\nThank you for reporting the $140.00 ATM dispute.\n\nOur preliminary check shows a discrepancy with the ATM settlement log, and our team is missing the ATM receipt to complete verification. Please reply with any ATM slip or branch photo within our policy window (currently 15 days), or confirm if unavailable so a human specialist can complete the reconciliation.\n\nRegards,\nNorthbridge Disputes Team',
    rating:null
  },
  {
    id:'DSP-2026-8404', uc:'UC4', title:'Legal Threat Overrides Small Amount',
    rawId:'CRM-8404', segment:'Retail', channel:'Email', lang:'EN',
    reason:'Overdraft Fee Dispute', amount:75, crmCriticality:'Low', customerWordingUrgency:'Customer wrote "URGENT!!"',
    sentiment:'Angry', aiLegalReview:'High â€” Legal Threat', reputationalRisk:'High',
    reputationalNote:'Cardholder threatens to post complaint publicly on X/Twitter & LinkedIn alongside Ombudsman escalation.',
    legalRisk:'High', legalTrigger:{code:'REGULATOR_OMBUDSMAN', quote:'contacting the Banking Ombudsman and my attorney'},
    evidenceComplete:true, missingEvidence:[], recordConflict:false, cardAction:null, version:1, parentId:null, children:[],
    crmVerified:true, sysVerified:true, status:'open', queue:'L2',
    slaMinsLeft:14, slaTotalMins:60, claimedBy:null,
    transactions:[
      { id:'TXN-88412', date:'Dec 12, 2026', source:'Core Banking', description:'Overdraft Fee Assessment', amount:75, status:'Posted' }
    ],
    l1Reviewed:true,
    l1Review:{
      actor:'Sam Rivera',
      at:'10:40',
      checks:['bank_snap','txn_details','cat_amt','evidence','risk_tone'],
      ask:'need_direction',
      notes:'Confirmed $75 overdraft fee posted Dec 12. Cardholder threatens Ombudsman + posting on X/LinkedIn. Nora drafted a standard hold reply, but given High Reputational + Legal Risk, I recommend immediate goodwill fee reversal â€” seeking L2 direction.',
      divergedFromAi:true,
      aiDraftBaseline:'Dear Cardholder (Ref: DSP-2026-8404),\n\nThank you for bringing your $75.00 overdraft fee concern to our attention.\n\nYour case has been escalated to a Senior Disputes Manager for priority review. A specialist will respond via your registered channel shortly.\n\nSincerely,\nNorthbridge Disputes Team'
    },
    msg:'URGENT!! CRITICAL!! You charged me a $75 overdraft fee in error! I am extremely unhappy and will close my account immediately and post this across X and LinkedIn if not fixed today. I am contacting the Banking Ombudsman and my attorney on Monday.',
    draft:'Dear Cardholder (Ref: DSP-2026-8404),\n\nThank you for bringing your $75.00 overdraft fee concern to our attention.\n\nYour case has been escalated to a Senior Disputes Manager for priority review. A specialist will respond via your registered channel shortly.\n\nSincerely,\nNorthbridge Disputes Team',
    rating:null
  },
  {
    id:'DSP-2026-8405', uc:'UC5', title:'Parent/Child Split & v2 Rejection',
    rawId:'CRM-8405', segment:'SME', channel:'Email', lang:'EN',
    reason:'Merchant Refund Not Credited + Fee', amount:420, crmCriticality:'Medium', customerWordingUrgency:'Standard',
    sentiment:'Angry', aiLegalReview:'Watch â€” Repeat Dispute', reputationalRisk:'Medium',
    reputationalNote:'Repeat v2 rejection; SME finance team warned of public vendor review.',
    legalRisk:'Low', legalTrigger:null, evidenceComplete:true, missingEvidence:[],
    recordConflict:false, cardAction:null, version:2, parentId:null, children:['DSP-2026-8405-A ($420 Refund)','DSP-2026-8405-B ($185 Fee)'],
    v2Summary:'Account rejected v1 resolution ("Refund amount is still missing from Nov statement and they also charged a $185 wire fee"). Split into 2 child disputes and escalated to human operator.',
    crmVerified:true, sysVerified:true, status:'open', queue:'L2',
    slaMinsLeft:55, slaTotalMins:180, claimedBy:null,
    transactions:[
      { id:'TXN-87104', date:'Nov 28, 2026', source:'Core Banking', description:'Merchant Refund — Pending Credit', amount:420, status:'Not Posted' },
      { id:'TXN-87109', date:'Nov 29, 2026', source:'Core Banking', description:'Settlement Wire Fee', amount:185, status:'Posted' }
    ],
    msg:'[v2 Reopened] I am rejecting the previous closure. The $420 merchant refund still has not posted to our November statement, AND you also charged an incorrect $185 wire fee on the same settlement.',
    draft:'Dear SME Account Desk (Ref: DSP-2026-8405-v2),\n\nWe have reopened your dispute and linked both items for review: $420.00 (DSP-2026-8405-A) and $185.00 (DSP-2026-8405-B).\n\nA senior disputes specialist is reviewing both entries against your November statement and will provide a consolidated update shortly.\n\nRegards,\nNorthbridge Disputes Team',
    rating:null
  },
  {id:'DSP-2026-8406',uc:null,title:'Wire Transfer Fee Overcharge',rawId:'CRM-8406',segment:'SME',channel:'Email',lang:'EN',reason:'Account Fee Dispute',amount:310,crmCriticality:'Medium',customerWordingUrgency:'Standard',sentiment:'Frustrated',aiLegalReview:'Watch â€” SME Tier',reputationalRisk:'Low',legalRisk:'Low',evidenceComplete:true,missingEvidence:[],recordConflict:false,version:1,parentId:null,children:[],crmVerified:true,sysVerified:true,status:'open',queue:'L2',slaMinsLeft:190,slaTotalMins:360,claimedBy:null,transactions:[{id:'TXN-86502',date:'Dec 08, 2026',source:'Core Banking',description:'International Wire Fee',amount:310,status:'Posted'}],l1Reviewed:true,l1Review:{actor:'Sam Rivera',at:'10:15',checks:['bank_snap','txn_details','cat_amt','evidence','risk_tone'],ask:'need_direction',notes:'SME tier waiver terms expire next week; Nora suggested standard fee review, but I recommend confirming whether the December waiver applies before issuing $310 credit.',divergedFromAi:true,aiDraftBaseline:'Dear SME Account Desk (Ref: DSP-2026-8406),\n\nWe are reviewing your $310.00 fee dispute under your SME tier terms.\n\nRegards,\nNorthbridge Disputes Team'},msg:'We were billed $310 for an international wire fee that should be waived under our SME tier.',draft:'Dear SME Account Desk (Ref: DSP-2026-8406),\n\nWe have verified your SME tier eligibility for the $310.00 wire fee dispute and escalated to our Disputes Manager for final waiver sign-off.\n\nRegards,\nNorthbridge Disputes Team',rating:null},
  {id:'DSP-2026-8407',uc:null,title:'Double Direct Debit',rawId:'CRM-8407',segment:'SME',channel:'Web Form',lang:'EN',reason:'Duplicate Debit',amount:460,crmCriticality:'Medium',customerWordingUrgency:'Standard',sentiment:'Calm',aiLegalReview:'Clear',reputationalRisk:'Low',legalRisk:'Low',evidenceComplete:true,missingEvidence:[],recordConflict:false,version:1,parentId:null,children:[],crmVerified:true,sysVerified:true,status:'open',queue:'L2',slaMinsLeft:210,slaTotalMins:360,claimedBy:null,transactions:[{id:'TXN-86911',date:'Dec 10, 2026',source:'Core Banking',description:'Supplier Direct Debit (#1)',amount:460,status:'Posted'},{id:'TXN-86912',date:'Dec 10, 2026',source:'Core Banking',description:'Supplier Direct Debit (#2)',amount:460,status:'Posted'}],l1Reviewed:true,l1Review:{actor:'Sam Rivera',at:'10:28',checks:['bank_snap','txn_details','cat_amt','evidence','risk_tone'],ask:'approve_draft',notes:'Confirmed both $460.00 debits cleared on Dec 10. Fully agree with Nora\'s extraction and draft.',divergedFromAi:false,aiDraftBaseline:'Dear SME Account Desk (Ref: DSP-2026-8407),\n\nWe have verified the duplicate $460.00 direct debit and queued it for manager approval.\n\nRegards,\nNorthbridge Disputes Team'},msg:'Our supplier direct debit of $460.00 cleared twice on Dec 10.',draft:'Dear SME Account Desk (Ref: DSP-2026-8407),\n\nWe have verified the duplicate $460.00 direct debit and queued it for manager approval.\n\nRegards,\nNorthbridge Disputes Team',rating:null},
  {id:'DSP-2026-8408',uc:null,title:'Standing Order After Cancellation',rawId:'CRM-8408',segment:'Retail',channel:'Web Form',lang:'ES',reason:'Standing Order After Cancellation',amount:245,crmCriticality:'Low',customerWordingUrgency:'Standard',sentiment:'Frustrated',aiLegalReview:'Clear',reputationalRisk:'Low',legalRisk:'Low',evidenceComplete:true,missingEvidence:[],recordConflict:false,version:1,parentId:null,children:[],crmVerified:true,sysVerified:true,status:'open',queue:'L2',slaMinsLeft:320,slaTotalMins:480,claimedBy:null,msg:'CancelÃ© mi orden permanente el mes pasado y aÃºn asÃ­ se cobraron $245.00.',draft:'Estimado/a titular (Ref: DSP-2026-8408),\n\nHemos recibido su disputa por $245.00 y estÃ¡ en revisiÃ³n para aprobaciÃ³n.\n\nAtentamente,\nEquipo de Disputas Northbridge',rating:null},
  {id:'DSP-2026-8409',uc:null,title:'Card Chargeback Notice',rawId:'CRM-8409',segment:'Strategic',channel:'Email',lang:'EN',reason:'Card Chargeback Notice',amount:120,crmCriticality:'High',customerWordingUrgency:'Standard',sentiment:'Calm',aiLegalReview:'Clear',reputationalRisk:'Low',legalRisk:'Low',evidenceComplete:true,missingEvidence:[],recordConflict:false,version:1,parentId:null,children:[],crmVerified:true,sysVerified:true,status:'crm_handback',queue:'L1',slaMinsLeft:95,slaTotalMins:180,claimedBy:'Sam Rivera',msg:'Disputing a $120.00 chargeback fee on our corporate merchant acquiring account.',draft:'Dear Strategic Account Desk (Ref: DSP-2026-8409),\n\nYour $120.00 chargeback fee dispute has been approved for reversal. The credit will reflect on your account shortly.\n\nRegards,\nNorthbridge Disputes Team',rating:null},
  {id:'DSP-2026-8410',uc:null,title:'Exchange Rate Discrepancy',rawId:'CRM-8410',segment:'Standard',channel:'Email',lang:'EN',reason:'Exchange Rate Error',amount:185,crmCriticality:'Medium',customerWordingUrgency:'Standard',sentiment:'Calm',aiLegalReview:'Clear',reputationalRisk:'Low',legalRisk:'Low',evidenceComplete:true,missingEvidence:[],recordConflict:false,version:1,parentId:null,children:[],crmVerified:true,sysVerified:true,status:'delivered',queue:'L1',slaMinsLeft:0,slaTotalMins:360,claimedBy:'Sam Rivera',msg:'The FX rate applied to my â‚¬1,200 transfer resulted in a $185.00 overcharge.',draft:'Dear Cardholder (Ref: DSP-2026-8410),\n\nWe have approved a $185.00 FX adjustment to your account. Please let us know if you accept this resolution.\n\nRegards,\nNorthbridge Disputes Team',rating:5},
  {id:'DSP-2026-8411',uc:null,title:'Failed Payment Still Debited',rawId:'CRM-8411',segment:'Retail',channel:'Chat',lang:'EN',reason:'Failed Payment Debited',amount:64,crmCriticality:'Low',customerWordingUrgency:'Standard',sentiment:'Angry',aiLegalReview:'Clear',reputationalRisk:'Low',legalRisk:'Low',evidenceComplete:true,missingEvidence:[],recordConflict:false,version:1,parentId:null,children:[],crmVerified:true,sysVerified:true,status:'closed',queue:'L1',slaMinsLeft:0,slaTotalMins:360,claimedBy:'Sam Rivera',msg:'My bill payment of $64.00 failed in the app but my balance dropped.',draft:'Dear Cardholder (Ref: DSP-2026-8411),\n\nYour $64.00 failed payment has been credited back.\n\nRegards,\nNorthbridge Disputes Team',rating:2},
  {
    id:'DSP-2026-8412', uc:null, title:'Statement Photo OCR Extraction',
    rawId:'CRM-8412', segment:'Retail', cardType:'Platinum Credit', channel:'Web Form', lang:'EN',
    reason:'Unrecognized Merchant Charge', amount:165, crmCriticality:'Medium', customerWordingUrgency:'Standard',
    sentiment:'Calm', aiLegalReview:'Clear', reputationalRisk:'Low',
    legalRisk:'Low', legalTrigger:null, evidenceComplete:true, missingEvidence:[],
    recordConflict:false, cardAction:null, version:1, parentId:null, children:[],
    crmVerified:true, sysVerified:true, status:'open', queue:'L1',
    slaMinsLeft:85, slaTotalMins:180, claimedBy:null,
    msg:'Please check the highlighted line on my printed credit card statement photo â€” I did not authorize the $165.00 charge from "Nordic Rail".',
    attachment:{
      name:'statement_photo_dec.jpg',
      type:'Photo Â· Printed Credit Card Statement'
    },
    draft:'Dear Cardholder (Ref: DSP-2026-8412),\n\nWe have reviewed the highlighted $165.00 Nordic Rail charge from your December statement under your Platinum Credit card policy.\n\nOur team has queued the provisional credit for final approval.\n\nRegards,\nNorthbridge Disputes Team',
    rating:null
  },
  {
    id:'DSP-2026-8413', uc:null, title:'Ambiguous Dual-Policy Match',
    rawId:'CRM-8413', segment:'Strategic', cardType:'Platinum Credit', channel:'Email', lang:'EN',
    reason:'Travel Booking Chargeback', amount:275, crmCriticality:'Medium', customerWordingUrgency:'Standard',
    sentiment:'Frustrated', aiLegalReview:'Watch â€” Dual Policy', reputationalRisk:'Low',
    legalRisk:'Low', legalTrigger:null, evidenceComplete:true, missingEvidence:[],
    recordConflict:false, cardAction:null, version:1, parentId:null, children:[],
    crmVerified:true, sysVerified:true, status:'open', queue:'L1',
    slaMinsLeft:70, slaTotalMins:180, claimedBy:null,
    msg:'My $275.00 airline booking fee appears posted on my Platinum Credit statement even though the merchant said it was a temporary hold.',
    ambiguity:{
      prompt:'Model detected two valid policy paths for this $275.00 Platinum Credit dispute. Select the applicable path:',
      options:[
        {id:'A', label:'Platinum Travel Protection (Credit <= $300)', ruleHint:'Applies R5 Card-Tier Waiver -> L1 Approval', draftPatch:'Dear Cardholder (Ref: DSP-2026-8413),\n\nUnder your Platinum Credit Travel Protection benefit, we are issuing a $275.00 provisional credit.\n\nRegards,\nNorthbridge Disputes Team'},
        {id:'B', label:'Merchant Pre-Auth Hold (Escalate to L2)', ruleHint:'Escalate to L2 Specialist for settlement check', draftPatch:'Dear Cardholder (Ref: DSP-2026-8413),\n\nYour $275.00 charge appears as a pending merchant pre-authorization and has been escalated to an L2 specialist for settlement verification.\n\nRegards,\nNorthbridge Disputes Team'}
      ],
      chosenOption:null
    },
    draft:'[Awaiting operator selection between Option A and Option B]',
    rating:null
  },
  {
    id:'DSP-2026-8414', uc:null, title:'Duplicate Debit + Regulator Warning',
    rawId:'CRM-8414', segment:'Retail', channel:'Email', lang:'EN',
    reason:'Duplicate Debit', amount:185, crmCriticality:'High', customerWordingUrgency:'Urgent',
    sentiment:'Angry', aiLegalReview:'High â€” Legal Threat', reputationalRisk:'High',
    reputationalNote:'Cardholder threatens to escalate to CFPB and post on social media if not reversed today.',
    legalRisk:'High', legalTrigger:{code:'REGULATOR_CFPB', quote:'filing a CFPB complaint today'},
    evidenceComplete:true, missingEvidence:[], recordConflict:false, cardAction:null, version:1, parentId:null, children:[],
    crmVerified:true, sysVerified:true, status:'open', queue:'L1',
    slaMinsLeft:18, slaTotalMins:60, claimedBy:null,
    msg:'This is completely unacceptable! You debited $185.00 twice for my utility bill yesterday. Fix this today or I am filing a CFPB complaint and posting screenshots online!',
    draft:'Dear Cardholder (Ref: DSP-2026-8414),\n\nWe sincerely apologize for the duplicate $185.00 debit. Our senior specialist team has prioritized your case for immediate review and reversal.\n\nRegards,\nNorthbridge Disputes Team',
    rating:null
  },
  {
    id:'DSP-2026-8415', uc:null, title:'High-Value Corporate Wire Inquiry',
    rawId:'CRM-8415', segment:'Corporate', channel:'Email', lang:'EN',
    reason:'Unauthorized Wire Transfer', amount:1250, crmCriticality:'High', customerWordingUrgency:'Standard',
    sentiment:'Calm', aiLegalReview:'Clear', reputationalRisk:'Low',
    legalRisk:'Low', legalTrigger:null, evidenceComplete:true, missingEvidence:[],
    recordConflict:false, cardAction:null, version:1, parentId:null, children:[],
    crmVerified:true, sysVerified:true, status:'open', queue:'L1',
    slaMinsLeft:24, slaTotalMins:90, claimedBy:null,
    msg:'Hello team, could you please review a $1,250.00 outgoing wire (Ref #W-8821) that our treasury desk did not authorize? Thank you for your help.',
    draft:'Dear Treasury Desk (Ref: DSP-2026-8415),\n\nThank you for alerting us to the $1,250.00 wire transfer. Because this exceeds the standard threshold, our L1 team is validating the treasury log before escalating for L2 manager sign-off.\n\nRegards,\nNorthbridge Disputes Team',
    rating:null
  },
  {
    id:'DSP-2026-8416', uc:null, title:'Cancelled Subscription Still Billed',
    rawId:'CRM-8416', segment:'Retail', channel:'Chat', lang:'EN',
    reason:'Recurring Charge After Cancellation', amount:89, crmCriticality:'Medium', customerWordingUrgency:'Standard',
    sentiment:'Angry', aiLegalReview:'Clear', reputationalRisk:'Low',
    legalRisk:'Low', legalTrigger:null, evidenceComplete:true, missingEvidence:[],
    recordConflict:false, cardAction:null, version:1, parentId:null, children:[],
    crmVerified:true, sysVerified:true, status:'open', queue:'L1',
    slaMinsLeft:65, slaTotalMins:180, claimedBy:null,
    msg:'Ridiculous! I cancelled this $89.00 gym membership three weeks ago and you still let them charge my card again!! Stop letting them bill me!',
    draft:'Dear Cardholder (Ref: DSP-2026-8416),\n\nWe understand your frustration regarding the $89.00 recurring charge. We have verified your cancellation notice and queued a chargeback reversal.\n\nRegards,\nNorthbridge Disputes Team',
    rating:null
  },
  {
    id:'DSP-2026-8417', uc:null, title:'Foreign Fee Waiver Request',
    rawId:'CRM-8417', segment:'Retail', channel:'Chat', lang:'ES',
    reason:'Foreign Transaction Fee', amount:28.50, crmCriticality:'Low', customerWordingUrgency:'Standard',
    sentiment:'Calm', aiLegalReview:'Clear', reputationalRisk:'Low',
    legalRisk:'Low', legalTrigger:null, evidenceComplete:true, missingEvidence:[],
    recordConflict:false, cardAction:null, version:1, parentId:null, children:[],
    crmVerified:true, sysVerified:true, status:'open', queue:'L1',
    slaMinsLeft:240, slaTotalMins:480, claimedBy:null,
    msg:'Hola, notÃ© una comisiÃ³n internacional de $28.50 en mi compra de viaje. Â¿PodrÃ­an revisarla cuando tengan un momento? Muchas gracias.',
    draft:'Estimado/a titular (Ref: DSP-2026-8417),\n\nCon gusto hemos revisado su solicitud y procesado el reembolso de la comisiÃ³n de $28.50.\n\nAtentamente,\nEquipo de Disputas Northbridge',
    rating:null
  },
  {
    id:'DSP-2026-8418', uc:null, title:'Minor Merchant Overcharge',
    rawId:'CRM-8418', segment:'Retail', channel:'Web Form', lang:'EN',
    reason:'Merchant Overcharge', amount:42, crmCriticality:'Low', customerWordingUrgency:'Standard',
    sentiment:'Calm', aiLegalReview:'Clear', reputationalRisk:'Low',
    legalRisk:'Low', legalTrigger:null, evidenceComplete:true, missingEvidence:[],
    recordConflict:false, cardAction:null, version:1, parentId:null, children:[],
    crmVerified:true, sysVerified:true, status:'open', queue:'L1',
    slaMinsLeft:310, slaTotalMins:480, claimedBy:null,
    msg:'Hi, my receipt from Harbor CafÃ© shows $18.00, but my card was charged $60.00 ($42.00 difference). I attached the receipt.',
    draft:'Dear Cardholder (Ref: DSP-2026-8418),\n\nThank you for sending your receipt. We have verified the $42.00 overcharge and queued the credit for approval.\n\nRegards,\nNorthbridge Disputes Team',
    rating:null
  },
  {
    id:'DSP-2026-8419', uc:null, title:'Cross-Border Settlement Delay',
    rawId:'CRM-8419', segment:'SME', channel:'Email', lang:'EN',
    reason:'Delayed Settlement Credit', amount:840, crmCriticality:'High', customerWordingUrgency:'Standard',
    sentiment:'Frustrated', aiLegalReview:'Watch â€” SME Tier', reputationalRisk:'Medium',
    reputationalNote:'SME client waiting on supplier payout; third follow-up this week.',
    legalRisk:'Low', legalTrigger:null, evidenceComplete:true, missingEvidence:[],
    recordConflict:false, cardAction:null, version:1, parentId:null, children:[],
    crmVerified:true, sysVerified:true, status:'open', queue:'L2',
    slaMinsLeft:22, slaTotalMins:90, claimedBy:null,
    msg:'This is our third follow-up on the missing $840.00 merchant settlement from Tuesday. Our supplier is still waiting for funds.',
    draft:'Dear SME Account Desk (Ref: DSP-2026-8419),\n\nWe apologize for the delay on your $840.00 settlement. A Disputes Manager is releasing the clearing hold on priority.\n\nRegards,\nNorthbridge Disputes Team',
    rating:null
  }
];

const DASH_SERIES = {
  Hour: {
    labels:['10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00'],
    handled:[18,24,29,22,31,35,28,33],
    open:[12,14,11,15,13,10,14,11],
    v2:[1,0,2,1,1,2,1,2],
    unsat:[4.2,3.8,5.1,3.5,2.9,3.1,4.0,3.4],
    noraAcc:[91,92,92,93,94,95,95,96],
    disposalMins:[24,23,22,20,19,18,18,17],
    l1Util:[84,82,79,77,75,73,72,70],
    l2Util:[88,86,84,83,81,80,79,78],
    kpi:{handled:'220',disposal:'18m',open:'11',unsat:'3.6%',acc:'95.2%',agree:'89.4%',l1u:'70%',l2u:'78%'}
  },
  Day: {
    labels:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
    handled:[142,168,155,189,174,92,84],
    open:[24,19,22,16,18,12,11],
    v2:[5,7,4,6,8,3,2],
    unsat:[4.1,3.9,3.5,3.2,3.8,4.4,3.6],
    noraAcc:[89,90,91,93,94,95,95],
    disposalMins:[31,29,27,26,25,24,24],
    l1Util:[86,83,80,77,74,72,71],
    l2Util:[90,88,85,83,81,79,78],
    kpi:{handled:'1,004',disposal:'24m',open:'11',unsat:'3.8%',acc:'95.0%',agree:'89.1%',l1u:'71%',l2u:'78%'}
  },
  Month: {
    labels:['Jul','Aug','Sep','Oct','Nov','Dec'],
    handled:[2840,3120,3050,3410,3690,2180],
    open:[110,98,104,88,76,42],
    v2:[94,102,89,96,105,61],
    unsat:[5.2,4.8,4.5,4.1,3.9,3.6],
    noraAcc:[84,87,89,92,94,95],
    disposalMins:[38,35,33,31,29,26],
    l1Util:[91,88,84,79,75,72],
    l2Util:[93,90,87,84,81,79],
    kpi:{handled:'18,290',disposal:'29m',open:'42',unsat:'4.3%',acc:'95.0%',agree:'88.5%',l1u:'72%',l2u:'79%'}
  },
  Year: {
    labels:['2023','2024','2025','2026 YTD'],
    handled:[18400,26900,34200,38950],
    open:[420,310,195,42],
    v2:[810,940,1020,890],
    unsat:[7.4,6.1,4.9,3.9],
    noraAcc:[78,84,91,95],
    disposalMins:[46,39,34,29],
    l1Util:[94,88,80,72],
    l2Util:[95,91,85,79],
    kpi:{handled:'118,450',disposal:'31m',open:'42',unsat:'3.9%',acc:'95.0%',agree:'88.0%',l1u:'72%',l2u:'79%'}
  }
};

const SIM_PRESETS = {
  dup:{rawId:'CRM-9101',cardType:'Corporate',channel:'Email',lang:'EN',amount:38200,crmCriticality:'High',verified:true,isDispute:true,msg:'Our corporate operating account was debited twice for $38,200.00 for the same vendor settlement. Please reverse the duplicate entry.'},
  social:{rawId:'CRM-9102',cardType:'Platinum Credit',channel:'Web Form',lang:'EN',amount:195,crmCriticality:'High',verified:true,isDispute:true,msg:'I was charged $195.00 twice for my hotel deposit and nobody fixed it! If this is not refunded today I am posting screenshots on Twitter / X and LinkedIn to warn everyone.'},
  card:{rawId:'CRM-8402',cardType:'Standard Debit',channel:'Web Form',lang:'ES',amount:95,crmCriticality:'Medium',verified:true,isDispute:true,msg:'No reconozco un cargo de $95.00 en mi tarjeta. Â¿Pueden bloquear mi tarjeta?'},
  legal:{rawId:'CRM-8404',cardType:'Standard Checking',channel:'Email',lang:'EN',amount:75,crmCriticality:'Low',verified:true,isDispute:true,msg:'URGENT!! You charged a $75 overdraft fee in error. I am contacting the Banking Ombudsman and my attorney!'},
  atm:{rawId:'CRM-8403',cardType:'Standard Debit',channel:'Chat',lang:'EN',amount:140,crmCriticality:'Low',verified:true,isDispute:true,msg:'I tried to withdraw $140 at the Downtown ATM and received no cash, but my balance dropped. I threw away the receipt.'},
  split:{rawId:'CRM-8405',cardType:'Corporate',channel:'Email',lang:'EN',amount:420,crmCriticality:'Medium',verified:true,isDispute:true,msg:'Missing $420 merchant refund from Nov statement AND an incorrect $185 wire fee on the same settlement.'},
  ocr:{rawId:'CRM-8412',cardType:'Platinum Credit',channel:'Web Form',lang:'EN',amount:165,crmCriticality:'Medium',verified:true,isDispute:true,msg:'Please check the highlighted line on my printed credit card statement photo â€” I did not authorize the $165.00 charge from "Nordic Rail".',attachment:{name:'statement_photo_dec.jpg',type:'Photo Â· Printed Credit Card Statement'}},
  ambig:{rawId:'CRM-8413',cardType:'Platinum Credit',channel:'Email',lang:'EN',amount:275,crmCriticality:'Medium',verified:true,isDispute:true,msg:'My $275.00 airline booking fee appears posted on my Platinum Credit statement even though the merchant said it was a temporary hold.',ambiguity:{prompt:'Model detected two valid policy paths for this $275.00 Platinum Credit dispute. Select the applicable path:',options:[{id:'A',label:'Platinum Travel Protection (Credit <= $300)',ruleHint:'Applies R5 Card-Tier Waiver -> L1 Approval',draftPatch:'Dear Cardholder (Ref: DSP-2026-8413),\n\nUnder your Platinum Credit Travel Protection benefit, we are issuing a $275.00 provisional credit.\n\nRegards,\nNorthbridge Disputes Team'},{id:'B',label:'Merchant Pre-Auth Hold (Escalate to L2)',ruleHint:'Escalate to L2 Specialist for settlement check',draftPatch:'Dear Cardholder (Ref: DSP-2026-8413),\n\nYour $275.00 charge appears as a pending merchant pre-authorization and has been escalated to an L2 specialist.\n\nRegards,\nNorthbridge Disputes Team'}],chosenOption:null}},
  badid:{rawId:'CRM-UNVERIFIED',cardType:'Standard Debit',channel:'Email',lang:'EN',amount:95,crmCriticality:'Low',verified:false,isDispute:true,msg:'Please refund $95 from my card account immediately.'},
  refund:{rawId:'CRM-9103',cardType:'Corporate',channel:'Email',lang:'EN',amount:1850,crmCriticality:'Medium',verified:true,isDispute:true,msg:'A $1,850 merchant refund has not been credited after 14 days. We are reporting this to the banking regulator.'},
  chargeback:{rawId:'CRM-9104',cardType:'Corporate',channel:'Web Form',lang:'EN',amount:640,crmCriticality:'High',verified:true,isDispute:true,msg:'Forwarding a $640 card chargeback notice with a 15-minute response deadline.'},
  standing:{rawId:'CRM-8408',cardType:'Standard Checking',channel:'Web Form',lang:'ES',amount:245,crmCriticality:'Low',verified:true,isDispute:true,msg:'CancelÃ© mi orden permanente el mes pasado y aÃºn asÃ­ se cobraron $245.00 de mi cuenta.'},
  wirefee:{rawId:'CRM-8406',cardType:'Corporate',channel:'Email',lang:'EN',amount:310,crmCriticality:'Medium',verified:true,isDispute:true,msg:'We were billed $310 for an international wire fee that should be waived under our SME tier.'},
  loan:{rawId:'CRM-9105',cardType:'Corporate',channel:'Email',lang:'EN',amount:52000,crmCriticality:'High',verified:true,isDispute:true,msg:'Copying external counsel regarding $52,000 of incorrect loan interest due today. Legal action will follow if unresolved.'},
  nondisp:{rawId:'CRM-9106',cardType:'Standard Checking',channel:'Chat',lang:'EN',amount:0,crmCriticality:'Low',verified:true,isDispute:false,msg:'Hi, can you help me reset my online banking password? Also great service last week!'}
};

const INITIAL_RULESETS = [
  {
    id:'RS-2026-001',
    name:'Northbridge Standard Dispute Policy',
    version:'v1.1',
    parentId:'RS-2026-000',
    type:'truth_table',
    status:'approved_active',
    goLiveAt:'2026-12-01 00:00 UTC',
    scope:'Retail, SME & Corporate Â· EN & ES Â· All Channels',
    expiryDate:'2027-06-30',
    reviewDate:'2027-03-01',
    owners:'David Chen, Risk & Compliance',
    acls:'Edit: Rules Admin Â· Approve: L2 / Compliance Â· Read: L1, Tech Ops, Exec',
    maker:'David Chen',
    checker:'Priya Nair',
    approver:'Chief Risk Officer',
    regulatoryMandate:'Reg E / Reg Z / Banking Ombudsman',
    changeSummary:'Added R5 Platinum Credit Cap ($300) and standardized 15-day missing-evidence timeout.',
    l2Threshold:200,
    platinumCap:300,
    timeoutDays:15,
    rules:[
      {id:'R0', name:'Dual Identity Check Failed', field:'identity_verified', op:'eq', value:'false', cond:'CRM or System Identity Check Failed', out:'L1', lock:'Cannot auto-release'},
      {id:'R3', name:'Legal Liability High', field:'legal_risk', op:'eq', value:'High', cond:'Legal Risk = High (Escalate-Only)', out:'L2', lock:'Locked above financial rules'},
      {id:'R4', name:'L2 Financial Threshold', field:'amount', op:'gte', value:200, cond:'Amount >= L2 Financial Threshold', out:'L2', lock:'Bank-configurable parameter'},
      {id:'R5', name:'Platinum Credit Cap', field:'platinum_cap', op:'gte', value:300, cond:'Card Tier = Platinum Credit & Amount >= Cap', out:'L2', lock:'Product-specific refund policy'},
      {id:'R6', name:'Evidence Incomplete', field:'evidence_complete', op:'eq', value:'false', cond:'Missing Required Evidence (Timeout Active)', out:'L1', lock:'SLA paused until reply/timeout'},
      {id:'R7', name:'CRM Criticality High', field:'crm_criticality', op:'eq', value:'High', cond:'CRM Priority Tag = High', out:'L1', lock:'Red-bucket L1 validation first'},
      {id:'R8', name:'Standard Maker-Checker', field:'default', op:'always', value:'true', cond:'All Other Verified Disputes', out:'L1', lock:'Human approves before CRM handback'}
    ]
  },
  {
    id:'RS-2026-000',
    name:'Northbridge Initial PoC Baseline',
    version:'v1.0',
    parentId:null,
    type:'truth_table',
    status:'superseded',
    goLiveAt:'2026-10-15 00:00 UTC',
    scope:'Retail & SME Â· EN Only Â· Email & Web Form',
    expiryDate:'2026-12-01',
    reviewDate:'2026-11-15',
    owners:'David Chen, Risk & Compliance',
    acls:'Edit: Rules Admin Â· Approve: L2 / Compliance Â· Read: All',
    maker:'David Chen',
    checker:'Priya Nair',
    approver:'Chief Risk Officer',
    regulatoryMandate:'Reg E / Reg Z',
    changeSummary:'Initial PoC baseline before Platinum Credit cap and 15-day timeout.',
    l2Threshold:200,
    platinumCap:300,
    timeoutDays:30,
    rules:[
      {id:'R0', name:'Dual Identity Check Failed', field:'identity_verified', op:'eq', value:'false', cond:'CRM or System Identity Check Failed', out:'L1', lock:'Cannot auto-release'},
      {id:'R3', name:'Legal Liability High', field:'legal_risk', op:'eq', value:'High', cond:'Legal Risk = High (Escalate-Only)', out:'L2', lock:'Locked above financial rules'},
      {id:'R4', name:'L2 Financial Threshold', field:'amount', op:'gte', value:200, cond:'Amount >= L2 Financial Threshold', out:'L2', lock:'Bank-configurable parameter'},
      {id:'R6', name:'Evidence Incomplete', field:'evidence_complete', op:'eq', value:'false', cond:'Missing Required Evidence', out:'L1', lock:'SLA paused until reply'},
      {id:'R8', name:'Standard Maker-Checker', field:'default', op:'always', value:'true', cond:'All Other Verified Disputes', out:'L1', lock:'Human approves before CRM handback'}
    ]
  }
];

export { INITIAL_CASES, DASH_SERIES, SIM_PRESETS, INITIAL_RULESETS };

