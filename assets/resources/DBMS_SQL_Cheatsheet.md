# DBMS & SQL Cheatsheet (Demo Sample)
Course: CS303 · CampusOS Demo Resource

## Normalization Forms
- 1NF: Atomic values, no repeating groups.
- 2NF: In 1NF + no partial dependency on composite key.
- 3NF: In 2NF + no transitive dependency of non-key attributes.
- BCNF: Every determinant is a candidate key.

## Essential SQL Queries
SELECT department, COUNT(*) AS student_count
FROM students
WHERE semester >= 3
GROUP BY department
HAVING COUNT(*) > 10
ORDER BY student_count DESC;

## ACID Properties
- Atomicity: All or nothing.
- Consistency: Valid state to valid state.
- Isolation: Concurrent transactions don't interfere.
- Durability: Committed data persists across failures.
