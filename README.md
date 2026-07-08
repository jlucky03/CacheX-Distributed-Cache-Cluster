<!--- CacheX GitHub README -->

# CacheX

🚀 A distributed cache cluster simulator inspired by Redis Cluster and DynamoDB, featuring consistent hashing, replication, quorum protocols, failover recovery, WAL persistence, and real-time observability.

> Note: This preview shows the dashboard UI.  
> The complete distributed cache cluster requires Docker Compose locally because it uses multiple C++ TCP services, a coordinator, and cache nodes.

<p align="center">
  <a href="https://cachex-cluster.duckdns.org" target="_blank">
    <img src="https://img.shields.io/badge/Live%20Demo-👉%20cachex--cluster.duckdns.org-brightgreen?style=for-the-badge&logo=opsgenie" alt="Live Demo" />
  </a>
</p>

<p align="center">
  <strong>CacheX</strong> is a production-inspired distributed cache cluster simulator built with C++, Node.js, React, Docker, and Prometheus.
</p>

<p align="center">
  <em>Simulate consistent hashing, replication, quorum protocols, automatic failover, WAL persistence, and real-time observability.</em>
</p>

<p align="center">
  <a href="#license"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License" /></a>
  <img src="https://img.shields.io/badge/C%2B%2B-Modern-blue?logo=c%2B%2B" alt="C++" />
  <img src="https://img.shields.io/badge/React-React-blue?logo=react" alt="React" />
  <img src="https://img.shields.io/badge/Node.js-LTS-green?logo=node.js" alt="Node.js" />
  <img src="https://img.shields.io/badge/Docker-Docker-blue?logo=docker" alt="Docker" />
  <img src="https://img.shields.io/badge/Prometheus-Monitoring-orange?logo=prometheus" alt="Prometheus" />
  <img src="https://img.shields.io/badge/Express-API-grey?logo=express" alt="Express" />
  <img src="https://img.shields.io/badge/Recharts-Charts-red?logo=recharts" alt="Recharts" />
</p>

---

---

## 🌐 Live Deployment

The system control plane is live and monitored here:
🔗 **[https://cachex-cluster.duckdns.org](https://cachex-cluster.duckdns.org)**

> **Note:** The cloud sandbox dashboard visualizes the active live cluster. Running heavy volumetric local benchmarks or massive node teardown cycles requires running the stack via the Docker Compose guide below.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Dashboard Overview](#dashboard-overview)
- [Project Highlights](#project-highlights)
- [Screenshot Gallery](#screenshot-gallery)
- [System Design Deep Dive](#system-design-deep-dive)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Resume Impact](#resume-impact)
- [Future Roadmap](#future-roadmap)
- [License](#license)

---

## Overview

CacheX is a distributed caching simulator designed to demonstrate real-world cluster behavior in a fully containerized environment. It combines:

- A **C++ cache engine** with WAL persistence and replication.
- A **Node.js + Express backend API** for control plane operations.
- A **React dashboard** for live metrics, routing, and failover visualization.
- **Docker Compose orchestration** for local cluster simulation.
- **Prometheus monitoring** for observability.

CacheX models a cache cluster with consistent hashing, primary/replica distribution, quorum-based read/write behavior, automatic failover, dynamic membership, and real-time analytics.

---

## System Stats

| Capability | Value |
|------------|--------|
| Active Nodes | 3 |
| Maximum Nodes | 5 |
| Replication Factor | 2 |
| Write Quorum | 2 |
| Read Quorum | 1 |
| Transport | TCP Sockets |
| Monitoring | Prometheus |
| Deployment | Docker Compose |

## Features

### Core cluster capabilities

| Category | Feature | Why it matters |
| --- | --- | --- |
| 🔷 Distributed Systems | Consistent Hashing | Minimizes key movement during scaling and node changes. |
| 🔁 Replication | Primary + Replica architecture | Ensures redundancy and availability. |
| 📐 Quorum | Write Quorum = 2 | Enforces reliable writes across primary and replica. |
| 📘 Quorum | Read Quorum = 1 | Enables fast reads while preserving safety under failure. |
| ⚙️ Membership | Dynamic Node Join / Remove | Supports runtime cluster resizing and rebalancing. |
| 🚨 Fault Tolerance | Automatic Failover | Promotes replica nodes automatically when primaries fail. |

### Cache engine

| Category | Feature | Why it matters |
| --- | --- | --- |
| 🧠 Eviction | LRU Eviction | Keeps working set hot and bounded in memory. |
| ⏱️ Expiration | TTL support | Automatically expires stale cached entries. |
| 🔥 Hot Keys | Hot Key Detection | Tracks frequently accessed entries for analytics. |
| 🧹 Management | Cluster Clear | Resets cache state for testing and recovery. |
| 🧪 Load | Load Testing | Generates traffic to validate cluster behavior. |

### Reliability & observability

| Category | Feature | Why it matters |
| --- | --- | --- |
| 📝 Persistence | Write Ahead Log (WAL) | Enables recovery after crashes or restarts. |
| ♻️ Recovery | WAL Replay | Restores cache state from durable log entries. |
| 🔁 Promotion | Replica Promotion | Keeps continuity when nodes fail. |
| 📊 Monitoring | Prometheus metrics | Provides visibility into performance and health. |
| 📈 Visualization | Real-time dashboard | Shows request routing, latency, failover, and health trends. |

---

## Architecture

> **System topology**: CacheX is split into a dashboard UI, an API layer, a coordinator process, and distributed cache nodes.

```mermaid
flowchart TD
  UI[React Dashboard]
  API[Express Backend]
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

> The coordinator directs traffic, maintains the hash ring, and manages node state while the UI and API handle observability and control.

### Request flow

```mermaid
sequenceDiagram
  participant C as Client
  participant O as Coordinator
  participant P as Primary Node
  participant R as Replica Node

  C->>O: SET user1 lucky
  O->>P: Write
  O->>R: Replicate
  P-->>O: ACK
  R-->>O: ACK
  O-->>C: Success

  C->>O: GET user1
  O->>P: Read
  alt Primary Alive
    P-->>O: Value
    O-->>C: Value
  else Primary Down
    O->>R: Read
    R-->>O: Value
    O-->>C: Value
  end
```

> These diagrams highlight the core flow of set/get operations and the failover path when the primary node is unreachable.

---

## Dashboard Overview

CacheX includes a dashboard designed for operators and engineers:

- **Cluster Health** and **request metrics**.
- Visualized **key ownership** and **routing decisions**.
- Live **event timeline** for node joins, failures, promotions, and recovery.
- Metrics for **hit rate**, **request throughput**, and **node utilization**.
- Support for **synthetic traffic generation** and **load testing**.

The UI demonstrates how distributed cache concepts behave in real time and makes cluster behavior easy to inspect.

---

## Project Highlights

> **Key project learning outcomes and engineering impact.**

| Highlight | Description |
| --- | --- |
| 🧭 **Consistent Hashing** | Distributes keys uniformly across an active node ring with 500 virtual nodes per instance to minimize data migration during cluster resizing. |
| 🔁 **Replication & Quorum** | Enforces data durability and strong consistency by requiring Write Quorums ($W=2$) and Read Quorums ($R=1$) over replica pairs. |
| ⚡ **Persistent TCP Pooling** | Optimized the Node.js API to maintain long-lived multiplexed connections to the C++ core, eliminating socket connection overhead and maximizing throughput. |
| 🛡️ **Automatic Failover** | Detects primary node faults dynamically and shifts traffic seamlessly to backup replicas without causing transaction drops. |
| 📝 **WAL Recovery** | Features a self-healing C++ playback engine that parses disk write-ahead logs line-by-line to rebuild in-memory states after an engine crash. |
| 📊 **Real-Time Observability** | Leverages a timezone-agnostic Unix epoch event store to pipe throughput vectors, hit rates, and timeline data to a live monitoring dashboard. |

---

## Screenshot Gallery

### Cluster and Metrics

| Dashboard Overview | Node Join |
| --- | --- |
| ![Dashboard Overview](docs/screenshots/dashboard-overview.png) | ![Node Join](docs/screenshots/node-join.png) |
| Live cluster metrics and topology state. | Dynamic membership with node join events. |

### Routing and Events

| Request Routing & Failover | Cluster Events |
| --- | --- |
| ![Request Routing & Failover](docs/screenshots/request_routing_failover.png) | ![Cluster Events](docs/screenshots/cluster-events.png) |
| Visualizes request paths and failover handling. | Tracks events such as promotions and recoveries. |

### Hot Keys and Load Testing

| Hot Keys | Load Testing |
| --- | --- |
| ![Hot Keys](docs/screenshots/hot-keys.png) | ![Load Testing](docs/screenshots/load-testing.png) |
| Highlights frequently accessed keys and traffic patterns. | Simulates cluster load for performance validation. |

### Observability Charts

| Charts |
| --- |
| ![Charts](docs/screenshots/charts.png) |
| Time-series analytics for hit rate, throughput, and node metrics. |

---

## System Design Deep Dive

### Consistent Hashing

CacheX uses consistent hashing to assign keys across the active node ring. When nodes join or leave, only a small subset of keys must move, which reduces churn and preserves cache locality.

### Replication

Every key is stored on a primary node and a replica node. This dual-copy design provides redundancy while still enabling fast read and write operations.

### Quorum Reads/Writes

- **Write path:** Client → Coordinator → Primary + Replica.
- **Write quorum:** at least 2 acknowledgements are required.
- **Read path:** Client → Coordinator → Primary by default.
- **Read quorum:** 1 successful read is enough, while the coordinator can fall back to the replica if the primary fails.

This quorum strategy balances durability and availability in a simple, resilient cache cluster.

### Failover

When a primary node becomes unreachable, the coordinator detects the failure and promotes the replica to a serving role. Requests continue uninterrupted and the cluster maintains availability while recovery procedures execute.

### WAL Recovery

Write Ahead Logging records every mutation before the cluster acknowledges success. On restart, CacheX replays the WAL to restore dataset state, ensuring that cache entries survive process restarts and crash recovery.

### Rebalancing

Dynamic node membership is supported through hash ring updates and ownership migration. When new nodes join or existing nodes leave, CacheX rebalances key placement to maintain even distribution and minimize impact.

---

## Quick Start

```bash
git clone https://github.com/jlucky03/CacheX-Distributed-Cache-Cluster.git
cd CacheX-Distributed-Cache-Cluster
docker compose up -d --build
```

### Run locally

```bash
# Backend
cd backend
npm install
npm start

# Frontend
cd frontend
npm install
npm run dev
```

### Run coordinator and cache nodes manually

```bash
# Start coordinator binary
./cpp-core/coordinator_server

# Start cache nodes
./cpp-core/cache_node 5001
./cpp-core/cache_node 5002
./cpp-core/cache_node 5003
```

### Stop cluster

```bash
docker compose down
```

---

## Runtime Ports

| Service | Port |
|----------|------|
| Frontend Dashboard | 5173 |
| Backend API | 3000 |
| Coordinator | 7000 |
| Node1 | 5001 |
| Node2 | 5002 |
| Node3 | 5003 |
| Node4 | 5004 |
| Node5 | 5005 |

## Feature Matrix

| Feature | Status |
|----------|---------|
| Consistent Hashing | ✅ |
| Replication | ✅ |
| Quorum Reads/Writes | ✅ |
| Automatic Failover | ✅ |
| WAL Recovery | ✅ |
| Dynamic Node Join | ✅ |
| Dynamic Node Removal | ✅ |
| Key Rebalancing | ✅ |
| Prometheus Metrics | ✅ |
| Docker Compose | ✅ |
| GitHub Actions CI | ✅ |

## Project Structure

```text
CacheX-Distributed-Cache-Cluster/
├── backend/               # Express API, persistent connection queue, and metrics parser
│   ├── routes/
│   ├── services/          # coordinatorClient.js persistent TCP channel pool
│   └── server.js
├── frontend/              # React 18 + Vite monitoring console
│   ├── src/
│   │   ├── components/    # Sidebar, LoadingSkeletons, NodeStatusSection
│   │   ├── pages/         # OverviewPage, OperationsPage, MetricsPage, EventsPage
│   │   ├── services/      # api.js Axios gateway to reverse-proxy network (HTTPS URL base)
│   │   ├── utils/         # metrics.js (analytics math), clusterUtils.js (deduplication)
│   │   ├── main.jsx       # Root Router entry point
│   │   └── Layout.jsx     # Global data fetching manager and context provider
│   └── index.css
├── cpp-core/              # High-performance storage nodes & cluster router
│   ├── cache-node/        # server_docker.cpp (LRU memory core, file logs, streaming TCP loop)
│   ├── coordinator_server.cpp # Consistent hash ring core & quorum driver
│   ├── load_test.cpp      # Optimized native Winsock benchmarking script
│   └── CMakeLists.txt
├── docker-compose.yml
└── README.md
```
---

## Resume Impact

CacheX is an ideal portfolio project for showcasing distributed systems expertise because it combines:

- **Real distributed architecture** with coordinator, cache nodes, and replication.
- **Fault-tolerant behavior** with failover and replica promotion.
- **Persistence mechanisms** via WAL and recovery replay.
- **Observability tooling** with dashboards, metrics, and event timelines.
- **Containerized deployment** using Docker Compose for reproducible local clusters.

This project demonstrates practical experience in systems design, reliability engineering, and end-to-end observability.

---

## Future Roadmap

- [ ] Raft Consensus
- [ ] Kubernetes Deployment
- [ ] Grafana Integration
- [ ] Multi-Region Replication
- [ ] Snapshot Recovery

---

## License

CacheX is released under the [MIT License](LICENSE).
