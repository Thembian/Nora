(() => {
  'use strict';

  const USERS = [
    { id: 'sam', name: 'Sam Rivera', email: 'sam.rivera@northbridge.bank', role: 'L1', shortRole: 'L1 Analyst' },
    { id: 'priya', name: 'Priya Nair', email: 'priya.nair@northbridge.bank', role: 'L2', shortRole: 'L2 Manager' },
    { id: 'david', name: 'David Chen', email: 'david.chen@northbridge.bank', role: 'RULES', shortRole: 'Rules Admin' }
  ];

  NORA.config = { USERS };
})();
