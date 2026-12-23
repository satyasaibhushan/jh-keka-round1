import { callNumbers, SEVERITY_TYPES } from "./config.js";
import { makeAPICall } from "./exotelService.js";
import { createStore } from "./store.js"

const incidentsStore = createStore()

//req example:
// {
//   "serviceId": "svc-payments",
//   "severity": "CRITICAL",
//   "title": "Payment gateway timeout",
//   "description": "p99 latency > 5s for 3 minutes",
//   "dedupKey": "payments-latency-001",
//   "timestamp": "2026-06-09T10:15:30Z"
// }
export async function createIncident(incident) {
  const { serviceId, severity, title, description, dedupKey, timestamp } = incident;

  incident.status = "TRIGGERED"
  incident.createdAt = new Date()
  incident.notification = null
  incident.id = incident.dedupKey

  incidentsStore.save(incident)

  if (severity === SEVERITY_TYPES.info) return incident;

  const notification = {
    "channel": "PHONE",
    "status": "SKIPPED",
    "providerCallId": null,
    "lastError": null
  }

  incident.notification = notification

  if (severity === SEVERITY_TYPES.warning) {
    notification.reason = "severity below threshold";
    incidentsStore.save(incident)
    return incident;
  }

  try {
    const message = `CRITICAL: ${title}`
    const callID = callNumbers[serviceId]
    let apiresponse
    if(callID) apiresponse = await makeAPICall(callID, message)

    console.log(apiresponse, callID)
    
    notification.status = "SENT"
    notification.providerCallId = apiresponse.callSid
    incident.status = "NOTIFIED"
  }
  catch(error) {
    notification.status = "FAILED"
    notification.lastError = error.message
    console.log(error)
  }
  incidentsStore.save(incident)
  
  return incident
}

export async function getIncidents(status) {
  console.log("here",incidentsStore.list(),status)
  if (!status) return await incidentsStore.list();

  return await incidentsStore.list().filter(i=>i.status == status)
}