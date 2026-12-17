# Operating Systems — Process Scheduling Notes (Demo Sample)
Course: CS302 · CampusOS Demo Resource

## Scheduling Criteria
- CPU Utilization: Keep the CPU as busy as possible.
- Throughput: Number of processes completed per unit time.
- Turnaround Time: Completion Time - Arrival Time.
- Waiting Time: Turnaround Time - Burst Time.
- Response Time: Time from submission until first response.

## Algorithms Summary
1. FCFS (First-Come, First-Served): Non-preemptive, simple queue, prone to convoy effect.
2. SJF (Shortest Job First): Optimal average waiting time, requires burst prediction.
3. Round Robin (RR): Preemptive with time quantum q; fair for time-sharing systems.
4. Priority Scheduling: Can cause starvation; mitigated via aging.
