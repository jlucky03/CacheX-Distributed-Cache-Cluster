#include <iostream>
#include <vector>
#include <string>
#include <sstream>
#include <map>
#include <set>
#include <unordered_map>
#include <winsock2.h>
using namespace std;

struct Node {
    string name;
    string host;
    int port;
};

unordered_map<string, bool> alive;

class HashRing {
    map<size_t, Node> ring;
    int virtualNodes;

public:
    HashRing(int vnodes = 5) {
        virtualNodes = vnodes;
    }

    size_t getHash(string s) {
        return hash<string>{}(s);
    }

    void addNode(Node node) {
        for (int i = 0; i < virtualNodes; i++) {
            string vname = node.name + "#" + to_string(i);
            ring[getHash(vname)] = node;
        }
        alive[node.name] = true;
    }

    vector<Node> getNodes(string key, int count) {
        vector<Node> res;
        set<string> used;

        size_t h = getHash(key);
        auto it = ring.lower_bound(h);
        if (it == ring.end()) it = ring.begin();

        int checked = 0;
        int maxCheck = ring.size();

        while ((int)res.size() < count && checked < maxCheck) {
            Node node = it->second;

            if (!used.count(node.name) && alive[node.name]) {
                res.push_back(node);
                used.insert(node.name);
            }

            it++;
            if (it == ring.end()) it = ring.begin();

            checked++;
        }

        return res;
    }

    void showRing() {
        cout << "\n--- Hash Ring ---\n";
        for (auto &x : ring) {
            cout << x.first << " -> " << x.second.name
                 << " port " << x.second.port << '\n';
        }
        cout << "-----------------\n";
    }
};

string sendToNode(Node node, string command) {
    WSADATA ws;
    WSAStartup(MAKEWORD(2,2), &ws);

    SOCKET sock = socket(AF_INET, SOCK_STREAM, 0);

    sockaddr_in server;
    server.sin_family = AF_INET;
    server.sin_port = htons(node.port);
    server.sin_addr.s_addr = inet_addr(node.host.c_str());

    int conn = connect(sock, (sockaddr*)&server, sizeof(server));

    if (conn == SOCKET_ERROR) {
        closesocket(sock);
        WSACleanup();
        alive[node.name] = false;
        return "NODE_DOWN";
    }

    send(sock, command.c_str(), command.size(), 0);

    char buffer[1024];
    int bytes = recv(sock, buffer, sizeof(buffer) - 1, 0);

    if (bytes <= 0) {
        closesocket(sock);
        WSACleanup();
        alive[node.name] = false;
        return "NO_RESPONSE";
    }

    buffer[bytes] = '\0';

    closesocket(sock);
    WSACleanup();

    return string(buffer);
}

string getCommandType(string command) {
    stringstream ss(command);
    string cmd;
    ss >> cmd;
    return cmd;
}

string getKeyFromCommand(string command) {
    stringstream ss(command);
    string cmd, key;
    ss >> cmd >> key;
    return key;
}

void clusterStats() {
    cout << "\n--- Cluster Stats ---\n";

    vector<Node> all = {
        {"Node1", "127.0.0.1", 5001},
        {"Node2", "127.0.0.1", 5002},
        {"Node3", "127.0.0.1", 5003}
    };

    for (auto &node : all) {
        if (!alive[node.name]) {
            cout << node.name << " : DOWN\n";
            continue;
        }

        string res = sendToNode(node, "STATS");
        cout << node.name << " : " << res << '\n';
    }

    cout << "---------------------\n";
}

void showNodes() {
    cout << "\n--- Nodes ---\n";
    for (auto &x : alive) {
        cout << x.first << " : "
             << (x.second ? "UP" : "DOWN") << '\n';
    }
    cout << "-------------\n";
}

int main() {
    HashRing ring(5);

    ring.addNode({"Node1", "127.0.0.1", 5001});
    ring.addNode({"Node2", "127.0.0.1", 5002});
    ring.addNode({"Node3", "127.0.0.1", 5003});

    cout << "Coordinator Started with Node Health Tracking\n";
    cout << "Commands:\n";
    cout << "SET key value ttl\n";
    cout << "GET key\n";
    cout << "DEL key\n";
    cout << "RING\n";
    cout << "NODES\n";
    cout << "KILL Node2\n";
    cout << "RECOVER Node2\n";
    cout << "EXIT\n\n";

    while (true) {
        string command;
        cout << "> ";
        getline(cin, command);

        if (command == "EXIT") break;
        if (command.empty()) continue;

        string type = getCommandType(command);

        if (type == "RING") {
            ring.showRing();
            continue;
        }

        if (type == "CLUSTER_STATS") {
    clusterStats();
    continue;
}

        if (type == "NODES") {
            showNodes();
            continue;
        }

        if (type == "KILL") {
            string nodeName;
            stringstream ss(command);
            ss >> type >> nodeName;

            if (alive.count(nodeName)) {
                alive[nodeName] = false;
                cout << nodeName << " marked DOWN\n";
            } else {
                cout << "NODE_NOT_FOUND\n";
            }
            continue;
        }

        if (type == "RECOVER") {
            string nodeName;
            stringstream ss(command);
            ss >> type >> nodeName;

            if (alive.count(nodeName)) {
                alive[nodeName] = true;
                cout << nodeName << " marked UP\n";
            } else {
                cout << "NODE_NOT_FOUND\n";
            }
            continue;
        }

        string key = getKeyFromCommand(command);
        vector<Node> targets = ring.getNodes(key, 2);

        if (targets.empty()) {
            cout << "NO_ALIVE_NODES\n";
            continue;
        }

        Node primary = targets[0];

        cout << "[Primary] " << primary.name
             << " port " << primary.port << '\n';

        if (targets.size() > 1) {
            cout << "[Replica] " << targets[1].name
                 << " port " << targets[1].port << '\n';
        } else {
            cout << "[Replica] NONE\n";
        }

        if (type == "SET") {
            for (auto &node : targets) {
                string r = sendToNode(node, command);
                cout << node.name << " Response: " << r << '\n';
            }
        }
        else if (type == "GET") {
            bool found = false;

            for (auto &node : targets) {
                string r = sendToNode(node, command);

                if (r != "NODE_DOWN" && r != "NO_RESPONSE" && r != "NOT_FOUND") {
                    cout << r << '\n';
                    found = true;
                    break;
                }
            }

            if (!found) cout << "NOT_FOUND\n";
        }
        else if (type == "DEL") {
            for (auto &node : targets) {
                string r = sendToNode(node, command);
                cout << node.name << " Response: " << r << '\n';
            }
        }
        else {
            cout << "INVALID_COMMAND\n";
        }
    }

    return 0;
}