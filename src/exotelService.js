import { callNumbers, EXOTEL_URL } from "./config.js";

export async function makeAPICall(to, message) {
  const callNumber = callNumbers[to]
  if (!callNumber) return;
  const response = await fetch(`${EXOTEL_URL}/v1/calls`, {
    method: "POST",
    body: JSON.stringify({callNumber,message})
  })

  if (response.ok) {
    const res = await response.json();

    if (!res.status || !res.callSid) throw new Error("invalid, exotel service failed")

    return res;
  }
  else {
    throw new Error("exotel service failed")
  }
}