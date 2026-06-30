export const getEventDateTime = (eventDate, timeStr, defaultToStart = true) => {
  const dt = new Date(eventDate);
  if (!timeStr) {
    if (defaultToStart) {
      dt.setHours(0, 0, 0, 0);
    } else {
      dt.setHours(23, 59, 59, 999);
    }
    return dt;
  }

  let hours = 0;
  let minutes = 0;
  const cleanStr = timeStr.trim().toUpperCase();
  const isPm = cleanStr.includes('PM');
  const isAm = cleanStr.includes('AM');

  const timePart = cleanStr.replace(/[AP]M/, '').trim();
  const parts = timePart.split(':');

  if (parts.length >= 1) {
    hours = parseInt(parts[0], 10) || 0;
  }
  if (parts.length >= 2) {
    minutes = parseInt(parts[1], 10) || 0;
  }

  if (isPm && hours < 12) {
    hours += 12;
  } else if (isAm && hours === 12) {
    hours = 0;
  }

  dt.setHours(hours, minutes, 0, 0);
  return dt;
};

export const getEventStartDateTime = (eventDate, startTimeStr) => {
  return getEventDateTime(eventDate, startTimeStr, true);
};

export const getEventEndDateTime = (eventDate, endTimeStr) => {
  return getEventDateTime(eventDate, endTimeStr, false);
};

export const enrichEvent = (event) => {
  if (!event) return event;

  const eventObj = typeof event.toObject === 'function' ? event.toObject() : event;

  const now = new Date();
  const start = getEventStartDateTime(eventObj.date, eventObj.start_time);
  const end = getEventEndDateTime(eventObj.date, eventObj.end_time);

  let computedStatus = 'upcoming';
  if (eventObj.status === 'cancelled') {
    computedStatus = 'cancelled';
  } else if (now < start) {
    computedStatus = 'upcoming';
  } else if (now >= start && now < end) {
    computedStatus = 'ongoing';
  } else {
    computedStatus = 'completed';
  }

  eventObj.computedStatus = computedStatus;

  if (eventObj.attendance) {
    const attendanceLimit = new Date(end.getTime() + 15 * 60 * 1000);
    const isPastLimit = now > attendanceLimit;
    if (isPastLimit) {
      eventObj.attendance.attendanceOpen = false;
    }
  }

  return eventObj;
};
