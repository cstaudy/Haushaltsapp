'use strict';
// Isolated endpoint adapter. Membership is resolved server-side; client member lists are ignored.
const store=require('./shared-finance-store');
function endpointError(status,message){const e=new Error(message);e.status=status;return e}
function createSharedFinanceEndpoints({db,getMembership}){
 if(!db||typeof getMembership!=='function')throw new TypeError('db und Membership-Provider erforderlich');
 const context=(actorId,householdId)=>{const m=getMembership(actorId,householdId);if(!m||!Array.isArray(m.members)||!m.members.includes(actorId))throw endpointError(403,'Haushaltszugriff verweigert');return {members:m.members,role:m.role||'member'}};
 return {
  create({actorId,householdId,requestId,entry}){const c=context(actorId,householdId);return store.createSharedBooking({db,actorId,householdId,requestId,entry,members:c.members})},
  approve({actorId,householdId,bookingId,expectedVersion}){const c=context(actorId,householdId);const b=db.prepare('SELECT household_id FROM shared_bookings_v1 WHERE id=?').get(bookingId);if(!b||b.household_id!==householdId)throw endpointError(404,'Buchung nicht gefunden');return store.approveSharedBooking({db,actorId,bookingId,expectedVersion,members:c.members})},
  update({actorId,householdId,bookingId,requestId,expectedVersion,changes}){const c=context(actorId,householdId);const b=db.prepare('SELECT household_id FROM shared_bookings_v1 WHERE id=?').get(bookingId);if(!b||b.household_id!==householdId)throw endpointError(404,'Buchung nicht gefunden');return store.updateSharedBooking({db,actorId,bookingId,requestId,expectedVersion,changes,members:c.members})},
  summary({actorId,householdId}){const c=context(actorId,householdId);return store.listSharedSummary({db,actorId,householdId,members:c.members})}
 };
}
module.exports={createSharedFinanceEndpoints};

