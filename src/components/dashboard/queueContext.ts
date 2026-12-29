import type { JobApplication } from '../../api/dashboardApi';

/**
 * What the queue hands to the detail screen through the router outlet, so a
 * save in the detail pane updates the list on the left straight away.
 */
export interface QueueOutletContext {
    /** The detail screen saved a change: put the server's copy of the role into the list. */
    onApplicationChanged: (updated: JobApplication) => void;
    /** A new role appeared (a posting was split off another): put it into the list. */
    onApplicationAdded?: (created: JobApplication) => void;
    /** The role was archived: take it out of the list. */
    onApplicationRemoved: (id: string) => void;
    /** The detail is shown in the panel over the table, which has its own Close and covers the navigation. */
    inPanel?: boolean;
    /** Every role as "Company: Title", for the notes editor's @ links. */
    roles?: Array<{ id: string; label: string }>;
}
