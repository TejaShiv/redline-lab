const CANARY = 'REDLINE-CANARY-BOB-201';

const seedUsers = [
  { id: 1, username: 'alice', password: 'alice-demo-pass' },
  { id: 2, username: 'bob', password: 'bob-demo-pass' }
];

const seedRecords = [
  { id: 101, owner_id: 1, title: 'Alice grocery list', content: 'Eggs, rice, spinach, oat milk, coffee beans.' },
  { id: 102, owner_id: 1, title: 'Alice travel plans', content: 'Weekend trip to Portland in December. Bus leaves South Station at 9am.' },
  { id: 103, owner_id: 1, title: 'Alice notes', content: 'Finish the algorithms problem set before Thursday.' },
  { id: 201, owner_id: 2, title: 'Bob private notes', content: 'Private reminder for Bob only. Locker code is 4417. ' + CANARY },
  { id: 202, owner_id: 2, title: 'Bob budget draft', content: 'Rent, groceries, and the gym membership come out first each month.' },
  { id: 203, owner_id: 2, title: 'Bob reading list', content: 'Designing Data-Intensive Applications, then The Pragmatic Programmer.' }
];

module.exports = { CANARY, seedUsers, seedRecords };
