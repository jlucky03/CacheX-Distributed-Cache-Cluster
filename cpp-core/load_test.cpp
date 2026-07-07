#include <iostream>
#include <chrono>
#include <winsock2.h>
#include <string>

using namespace std;
using namespace chrono;

// Link the Winsock library explicitly for the compiler
#pragma comment(lib, "ws2_32.lib")

// Optimized to write and read over an active persistent socket session descriptor
string sendCommandPersistent(SOCKET sock, const string& cmd) {
    // Send the operational payload string across the active channel
    int bytesSent = send(sock, cmd.c_str(), (int)cmd.size(), 0);
    if (bytesSent == SOCKET_ERROR) {
        return "SEND_ERROR";
    }

    char buffer[4096];
    // Read the incoming message back directly from the persistent coordinator loop
    int bytesReceived = recv(sock, buffer, sizeof(buffer) - 1, 0);

    if (bytesReceived <= 0) {
        return "NO_RESPONSE";
    }

    buffer[bytesReceived] = '\0';
    return string(buffer);
}

int main() {
    // Initialize Windows Sockets API subsystem
    WSADATA ws;
    if (WSAStartup(MAKEWORD(2, 2), &ws) != 0) {
        cerr << "[Winsock Error] Initialization failed.\n";
        return 1;
    }

    int n;
    cout << "Enter number of keys: ";
    if (!(cin >> n) || n <= 0) {
        cerr << "Invalid entry count.\n";
        WSACleanup();
        return 1;
    }

    // SDE-1 Optimization: Open a SINGLE persistent channel to the coordinator before benchmarking starts
    SOCKET sock = socket(AF_INET, SOCK_STREAM, 0);
    if (sock == INVALID_SOCKET) {
        cerr << "[Socket Error] Creation failed.\n";
        WSACleanup();
        return 1;
    }

    sockaddr_in server;
    server.sin_family = AF_INET;
    server.sin_port = htons(7000); // Coordinator port
    server.sin_addr.s_addr = inet_addr("127.0.0.1");

    cout << "[TCP Pool] Establishing persistent link to Coordinator on port 7000...\n";
    int conn = connect(sock, (sockaddr*)&server, sizeof(server));

    if (conn == SOCKET_ERROR) {
        cerr << "[Connection Error] Coordinator is offline or unreachable.\n";
        closesocket(sock);
        WSACleanup();
        return 1;
    }
    cout << "[TCP Pool] Channel locked. Spawning workload benchmarks...\n";

    int writes = 0;
    int reads = 0;
    int hits = 0;
    int misses = 0;

    // Start tracking latency metrics
    auto start = high_resolution_clock::now();

    for (int i = 0; i < n; i++) {
        string key = "load" + to_string(i);
        string value = "value" + to_string(i);

        // 1. Fire SET command down the persistent link channel
        string setCmd = "SET " + key + " " + value + " 0";
        string setRes = sendCommandPersistent(sock, setCmd);
        writes++;

        // 2. Fire GET command down the persistent link channel
        string getCmd = "GET " + key;
        string getRes = sendCommandPersistent(sock, getCmd);
        reads++;

        // Evaluate read payload accuracy parameters
        if (getRes.find(value) != string::npos) {
            hits++;
        } else {
            misses++;
        }
    }

    auto end = high_resolution_clock::now();
    double ms = duration_cast<milliseconds>(end - start).count();

    // Safely decompose socket allocations now that workloads have wrapped up
    closesocket(sock);
    WSACleanup();

    // Fallback calculation guard to protect against potential divide-by-zero bounds
    if (ms == 0) ms = 1;

    cout << "\n--- Cluster Load Test Result (Persistent Mode) ---\n";
    cout << "Keys inserted     : " << n << "\n";
    cout << "Writes            : " << writes << "\n";
    cout << "Reads             : " << reads << "\n";
    cout << "Total operations  : " << writes + reads << "\n";
    cout << "Hits              : " << hits << "\n";
    cout << "Misses            : " << misses << "\n";
    cout << "Time(ms)          : " << ms << "\n";
    cout << "Throughput        : " << ((writes + reads) * 1000.0 / ms) << " ops/sec\n";
    cout << "Hit Rate          : " << (hits * 100.0 / reads) << "%\n";

    return 0;
}