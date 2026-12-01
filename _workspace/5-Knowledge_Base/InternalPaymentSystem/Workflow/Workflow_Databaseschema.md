# Workflow — Database Schema (v1.71.0)

- `Workflow` (`id`, `WorkflowCode`, `WorkflowName`)
- `WorkflowStatus` (`id`, `WorkflowID`, `StatusID`, `StatusCode`, `StatusName`, `IsInitial`, `IsFinal`, `SemanticStage`)
- `WorkflowStatusTransition` (`id`, `WorkflowID`, `FromStatusID`, `ToStatusID`, `PropertiesJSON`)
- `WorkflowHistory`, `WorkflowScriptRegistry`, `Status`, `StatusCategory`
