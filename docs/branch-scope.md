# OWN-01 branch selection

The Portal shell offers a Branch view selector. Its default, All branches,
includes only branches in the user's current `/me` tenant entry. Owners see
their tenant's branches; staff see their assigned manager/receptionist branches.
Inactive branches remain available for historical views and are labeled inactive.
Users without accessible branches see a disabled selector.

A selected branch is represented by `?branch=<gymId>`. The shell navigation and
back links retain that selection. Business changes start without a selection.
Unknown, removed, and unauthorized branch selections are cleared with history
replacement, including after a refreshed `/me` removes access. Browser back and
forward restore valid URL selections. Other query parameters survive selector
changes.

The business home displays the resolved scope. Settings, branch management and
staff remain business-wide. No member totals or reports are introduced: the
underlying workflows and counting decision remain in `../../todo.md`.

The selector is UI context, not authorization. Future report consumers must use
the resolved scope and enforce action permissions and branch authority on the
backend. The existing `/me` response provides the branch list; no API contract
or schema change is needed for this increment.

All business dates use the existing `Asia/Colombo` time utilities. The current
requirements now explicitly exclude configurable tenant/branch time zones.

Validation added (not executed at the user's request): branch selection and
URL recovery tests, Portal shell integration coverage, and a Sri Lankan midnight
boundary test.
