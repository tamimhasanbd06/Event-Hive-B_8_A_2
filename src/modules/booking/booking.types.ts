export interface BookingInput {event_id:number;tickets_booked:number;}
export interface BookingRow extends BookingInput {id:number;attendee_id:number;total_price:string;status:'confirmed'|'cancelled';created_at:Date;updated_at:Date;}
