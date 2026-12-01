# Payroll — System Architecture & Flow (v1.71.0)

Submit Payroll: `Available → Payable`; Duyệt xong: `Payable → Committed`; Rework (`IsFinal=false`): giữ HOLD; Reject (`IsFinal=true`): hoàn về `Available`.
