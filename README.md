# CacheX: Distributed Cache Cluster Simulator

A production-inspired distributed caching system built with C++, Node.js, React, Docker, and Prometheus featuring consistent hashing, replication, quorum-based reads/writes, failover recovery, WAL persistence, dynamic node membership, and real-time observability dashboards.

## Why This Project?

Modern distributed systems such as Redis Cluster, DynamoDB, Cassandra, and Memcached rely on concepts like partitioning, replication, failover, and observability.

CacheX was built to simulate these concepts end-to-end while providing a visual dashboard for monitoring cluster behavior in real time.

## Architecture

```mermaid
flowchart TD

UI[React Dashboard]
API[Express API]
COORD[Coordinator Server]

N1[Cache Node 1]
N2[Cache Node 2]
N3[Cache Node 3]

N4[Node 4 Optional]
N5[Node 5 Optional]

UI --> API
API --> COORD

COORD --> N1
COORD --> N2
COORD --> N3

COORD -. Dynamic Join .-> N4
COORD -. Dynamic Join .-> N5

N1 <--> N2
N2 <--> N3
N3 <--> N1
```

## Features

### Distributed Systems

- Consistent Hashing
- Primary + Replica architecture
- Replication Factor = 2
- Write Quorum = 2
- Read Quorum = 1
- Dynamic Node Join
- Dynamic Node Removal
- Automatic Failover
- Request Routing
- Key Rebalancing

### Cache Engine

- LRU Eviction
- TTL Expiration
- Hot Key Detection
- Cluster Clear
- Load Testing

### Reliability

- WAL Logging
- WAL Recovery
- Replica Promotion
- Node Health Monitoring

### Observability

- Real-time Dashboard
- Live Event Timeline
- Request Routing Visualization
- Failover Visualization
- Requests/sec Trend
- Hit Rate Trend
- Node Utilization
- Prometheus Metrics

## Dashboard Overview

![Dashboard](docs/screenshots/dashboard-overview.png)

---

## Dynamic Node Join

![Node Join](docs/screenshots/node-join.png)

---

## Request Routing

![Routing](docs/screenshots/request-routing.png)

---

## Cluster Events

![Events](docs/screenshots/cluster-events.png)

---

## Hot Keys

![Hot Keys](docs/screenshots/hot-keys.png)

---

## Load Testing

![Load Test](docs/screenshots/load-testing.png)

---

## Metrics & Charts

![Charts](docs/screenshots/charts.png)

## Tech Stack

| Layer | Technology |
|---------|------------|
| Cache Nodes | C++ |
| Networking | TCP Sockets |
| Routing | Consistent Hashing |
| Persistence | WAL |
| API Layer | Node.js + Express |
| Frontend | React + Vite |
| Charts | Recharts |
| Containerization | Docker |
| Monitoring | Prometheus |
| CI/CD | GitHub Actions |

## Consistent Hashing

CacheX uses consistent hashing to distribute keys across cache nodes.

Benefits:

- Minimal key movement during scaling
- Better load distribution
- Faster node addition/removal
- Industry-standard partitioning strategy

When a node joins or leaves, only a subset of keys need to be migrated.

## Replication and Quorum

Each key is stored on:

- Primary Node
- Replica Node

Replication Factor = 2

### Write Path

Client -> Coordinator -> Primary + Replica

Write succeeds when:

Write Quorum = 2

### Read Path

Client -> Coordinator -> Primary

If Primary is unavailable:

Client -> Replica

Read Quorum = 1

## Automatic Failover

If a primary node becomes unavailable:

1. Coordinator detects failure
2. Replica becomes serving node
3. Requests continue without interruption
4. Event timeline records failover

This behavior is visualized in the dashboard through the Failover Visualization panel.

## Dynamic Node Membership

The cluster supports:

- ADD_NODE
- REMOVE_NODE

New nodes are dynamically inserted into the hash ring.

Current implementation supports:

Node1
Node2
Node3

Optional Capacity Nodes:

Node4
Node5

When a node joins:

- Hash ring updates
- Key ownership changes
- Rebalancing occurs automatically

## Dashboard Features

### Overview
- Cluster health
- Requests
- Hit rate
- Recovery statistics

### Node Monitoring
- Status
- Requests
- Keys
- Hit rate
- Recovery count

### Analytics
- Hot keys
- Request routing
- Event timeline
- Load testing

### Observability
- Requests/sec
- Hit rate trends
- Node utilization

## Docker Setup

```bash
docker compose up -d --build
```

Stop:

```bash
docker compose down
```

## Running Locally

Backend

```bash
cd backend
npm install
npm start
```

Frontend

```bash
cd frontend
npm install
npm run dev
```

Coordinator

```bash
./coordinator
```

Nodes

```bash
./cache_node 5001
./cache_node 5002
./cache_node 5003
```