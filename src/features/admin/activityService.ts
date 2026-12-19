import { collection, getDocs,limit,orderBy, query, startAfter,Timestamp, where, type QueryConstraint, type QueryDocumentSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { VisitorEvent, VisitorEventType } from "@/types";

export const PAGE_SIZE = 25

export type StoredEvent = VisitorEvent & {id: string}

export interface EventFilters {
    type: VisitorEventType | ''
    from: string
    to:string
}

export interface EventPage {
    events: StoredEvent[]
    cursor:QueryDocumentSnapshot|null;
}

export const EVENT_TYPE_LABELS: Record<VisitorEventType,string>={
    page_view: 'Page view',
    project_view:'Project view',
    cv_download: 'CV download',
    external_link_click:'Link click',
    contact_submit: 'Contact submission'
}


export function describeEvent(event:StoredEvent):string{
    switch(event.type){
        case 'page_view':
            return event.referrerHost ? `from ${event.referrerHost}`: ''
        case 'project_view':
            return `from ${event.projectId}`
        case 'cv_download':
            return ''
        case 'external_link_click':
            return event.projectId ? `${event.target} (project: ${event.projectId})`: event.target
        case 'contact_submit':
            return event.success ? 'sent': 'failed'


    }
}

export const loadEventPage = async (filters:EventFilters, cursor:QueryDocumentSnapshot | null ): Promise<EventPage>=>{
    const constraints: QueryConstraint []=[]
    if (filters.type) constraints.push(where('type', '==', filters.type))
    if (filters.from){
        constraints.push(where('timestamp', '>=', Timestamp.fromDate(new Date(`${filters.from}T00:00:00`))))
    }
    if (filters.to){
        constraints.push(where('timestamp', '<=', Timestamp.fromDate(new Date(`${filters.to}T23:59:59.999`))))
    } 

    constraints.push(orderBy('timestamp', 'desc'))

    if (cursor) constraints.push(startAfter(cursor));
    constraints.push(limit(PAGE_SIZE))

    const snapshot = await getDocs(query(collection(db, 'events'), ...constraints))
    const events = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as StoredEvent)
    const last = snapshot.docs[snapshot.docs.length - 1] ?? null

    return { events, cursor: snapshot.docs.length === PAGE_SIZE ? last : null }
}
