#include <iostream>
#include <chrono>
#include <winsock2.h>

using namespace std;
using namespace chrono;

string sendCommand(string cmd) {
    SOCKET sock = socket(AF_INET, SOCK_STREAM, 0);

    sockaddr_in server;
    server.sin_family = AF_INET;
    server.sin_port = htons(7000); // coordinator port
    server.sin_addr.s_addr = inet_addr("127.0.0.1");

    int conn = connect(sock, (sockaddr*)&server, sizeof(server));

    if (conn == SOCKET_ERROR) {
        closesocket(sock);
        return "COORDINATOR_DOWN";
    }

    send(sock, cmd.c_str(), cmd.size(), 0);

    char buffer[4096];
    int bytes = recv(sock, buffer, sizeof(buffer) - 1, 0);

    if (bytes <= 0) {
        closesocket(sock);
        return "NO_RESPONSE";
    }

    buffer[bytes] = '\0';
    closesocket(sock);

    return string(buffer);
}

int main() {
    WSADATA ws;
    WSAStartup(MAKEWORD(2,2), &ws);

    int n;
    cout << "Enter number of keys: ";
    cin >> n;

    int writes = 0;
    int reads = 0;
    int hits = 0;
    int misses = 0;

    auto start = high_resolution_clock::now();

    for (int i = 0; i < n; i++) {
        string key = "load" + to_string(i);
        string value = "value" + to_string(i);

        string setCmd = "SET " + key + " " + value + " 0";
        string setRes = sendCommand(setCmd);
        writes++;

        string getCmd = "GET " + key;
        string getRes = sendCommand(getCmd);
        reads++;

        if (getRes.find(value) != string::npos) {
            hits++;
        } else {
            misses++;
        }
    }

    auto end = high_resolution_clock::now();

    double ms = duration_cast<milliseconds>(end - start).count();

    cout << "\n--- Cluster Load Test Result ---\n";
    cout << "Keys inserted     : " << n << "\n";
    cout << "Writes            : " << writes << "\n";
    cout << "Reads             : " << reads << "\n";
    cout << "Total operations  : " << writes + reads << "\n";
    cout << "Hits              : " << hits << "\n";
    cout << "Misses            : " << misses << "\n";
    cout << "Time(ms)          : " << ms << "\n";
    cout << "Throughput        : " << ((writes + reads) * 1000.0 / ms) << " ops/sec\n";
    cout << "Hit Rate          : " << (hits * 100.0 / reads) << "%\n";

    WSACleanup();
    return 0;
}