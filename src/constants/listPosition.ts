/**
 * For a list the phone must not move on its own. It would keep the row on the screen in its place
 * when the rows around it change: a row of cards starts on the right in Arabic and would leave its
 * start, and a page whose choices swap its list would scroll its choices out of sight.
 */
export const STAYS_PUT = { disabled: true }
