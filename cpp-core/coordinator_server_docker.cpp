#include <iostream>
#include <vector>
#include <string>
#include <sstream>
#include <map>
#include <set>
#include <unordered_map>
#include <algorithm>
#include <cstring>
#include <unistd.h>
#include <netdb.h>
#include <arpa/inet.h>
#include <netinet/in.h>
using namespace std;

struct Node {
    string name, host;
    int port;
};

unordered_map<string, bool> alive;

const int REPLICATION_FACTOR = 2;
const int WRITE_QUORUM = 2;
const int READ_QUORUM = 1;

vector<Node> allNodes = {
    {"Node1", "node1", 5001},
    {"Node2", "node2", 5002},
    {"Node3", "node3", 5003}
};

uint32_t stableHash(const string& s) {
    uint32_t hash = 2166136261u;

    for (unsigned char c : s) {
        hash ^= c;
        hash *= 16777619u;
    }

    return hash;
}

class HashRing {
    map<size_t, Node> ring;
    int virtualNodes;

public:
    HashRing(int vnodes = 100) {
        virtualNodes = vnodes;
    }

   size_t getHash(string s) {
    return stableHash(s);
}

    void addNode(Node node) {
        for (int i = 0; i < virtualNodes; i++) {
            string vname = node.name + "#" + to_string(i);
            ring[getHash(vname)] = node;
        }
        alive[node.name] = true;
    }

    void removeNode(string nodeName) {
        for (auto it = ring.begin(); it != ring.end(); ) {
            if (it->second.name == nodeName) it = ring.erase(it);
            else ++it;
        }
        alive.erase(nodeName);
    }

    vector<Node> getOriginalNodes(string key, int count) {
        vector<Node> res;
        set<string> used;

        if (ring.empty()) return res;

        size_t h = getHash(key);
        auto it = ring.lower_bound(h);
        if (it == ring.end()) it = ring.begin();

        int checked = 0;

        while ((int)res.size() < count && checked < (int)ring.size()) {
            Node node = it->second;

            if (!used.count(node.name)) {
                res.push_back(node);
                used.insert(node.name);
            }

            ++it;
            if (it == ring.end()) it = ring.begin();
            checked++;
        }

        return res;
    }
};

string sendToNode(Node node, string command) {
    int sock = socket(AF_INET, SOCK_STREAM, 0);

    if (sock < 0) {
        alive[node.name] = false;
        return "SOCKET_ERROR";
    }

    hostent* host = gethostbyname(node.host.c_str());

    if (host == nullptr) {
        close(sock);
        alive[node.name] = false;
        return "HOST_NOT_FOUND";
    }

    sockaddr_in server{};
    server.sin_family = AF_INET;
    server.sin_port = htons(node.port);
    memcpy(&server.sin_addr, host->h_addr, host->h_length);

    int conn = connect(sock, (sockaddr*)&server, sizeof(server));

    if (conn < 0) {
        close(sock);
        alive[node.name] = false;
        return "NODE_DOWN";
    }

    send(sock, command.c_str(), command.size(), 0);

    char buffer[4096];
    int bytes = recv(sock, buffer, sizeof(buffer) - 1, 0);

    if (bytes <= 0) {
        close(sock);
        alive[node.name] = false;
        return "NO_RESPONSE";
    }

    buffer[bytes] = '\0';
    close(sock);

    return string(buffer);
}

string getType(string command) {
    stringstream ss(command);
    string type;
    ss >> type;
    return type;
}

string getKey(string command) {
    stringstream ss(command);
    string type, key;
    ss >> type >> key;
    return key;
}

string clusterStats() {
    string ans = "{";

    for (int i = 0; i < (int)allNodes.size(); i++) {
        Node node = allNodes[i];

        ans += "\"" + node.name + "\":\"";

        if (!alive[node.name]) ans += "DOWN";
        else ans += sendToNode(node, "STATS");

        ans += "\"";
        if (i + 1 < (int)allNodes.size()) ans += ",";
    }

    ans += "}";
    return ans;
}

string clusterClear() {
    string ans = "{";

    for (int i = 0; i < (int)allNodes.size(); i++) {
        Node node = allNodes[i];

        ans += "\"" + node.name + "\":\"";

        if (!alive[node.name]) ans += "DOWN";
        else ans += sendToNode(node, "CLEAR");

        ans += "\"";
        if (i + 1 < (int)allNodes.size()) ans += ",";
    }

    ans += "}";
    return ans;
}

string nodesStatus() {
    string ans = "{";

    for (int i = 0; i < (int)allNodes.size(); i++) {
        Node node = allNodes[i];

        ans += "\"" + node.name + "\":\"";
        ans += alive[node.name] ? "UP" : "DOWN";
        ans += "\"";

        if (i + 1 < (int)allNodes.size()) ans += ",";
    }

    ans += "}";
    return ans;
}

string clusterTopKeys() {
    unordered_map<string, int> merged;

    for (auto &node : allNodes) {
        if (!alive[node.name]) continue;

        string res = sendToNode(node, "TOP_KEYS");

        if (res == "NODE_DOWN" || res == "NO_RESPONSE" || res == "INVALID_COMMAND") {
            continue;
        }

        if (res.size() <= 2) continue;

        size_t pos = 0;
        while ((pos = res.find("\"key\":\"", pos)) != string::npos) {
            pos += 7;
            size_t keyEnd = res.find('"', pos);
            if (keyEnd == string::npos) break;

            string key = res.substr(pos, keyEnd - pos);
            pos = keyEnd;

            size_t hitsPos = res.find("\"hits\":", pos);
            if (hitsPos == string::npos) break;
            hitsPos += 7;

            int hits = 0;
            while (hitsPos < res.size() && isdigit(static_cast<unsigned char>(res[hitsPos]))) {
                hits = hits * 10 + (res[hitsPos] - '0');
                hitsPos++;
            }

            merged[key] += hits;
            pos = hitsPos;
        }
    }

    vector<pair<int, string>> ranked;
    for (auto &entry : merged) {
        ranked.push_back({entry.second, entry.first});
    }

    sort(ranked.rbegin(), ranked.rend());

    string ans = "[";
    int lim = min(5, (int)ranked.size());

    for (int i = 0; i < lim; i++) {
        ans += "{\"key\":\"" + ranked[i].second +
               "\",\"hits\":" + to_string(ranked[i].first) + "}";

        if (i + 1 < lim) ans += ",";
    }

    ans += "]";
    return ans;
}

void logEvent(string type, string message) {
    cout << "EVENT " << type << " " << message << endl;
}

unordered_map<string, string> parseDumpKeys(string dump) {
    unordered_map<string, string> data;

    stringstream ss(dump);
    string line;

    while (getline(ss, line)) {
        if (line == "END") break;

        stringstream row(line);
        string tag, key, value;
        row >> tag >> key >> value;

        if (tag == "KEY" && !key.empty()) {
            data[key] = value;
        }
    }

    return data;
}

unordered_map<string, string> collectKeysFromNodes(vector<Node> sourceNodes) {
    unordered_map<string, string> allKeys;

    for (auto &node : sourceNodes) {
        if (!alive[node.name]) continue;

        string res = sendToNode(node, "DUMP_KEYS");

        if (res == "NODE_DOWN" ||
            res == "NO_RESPONSE" ||
            res == "SOCKET_ERROR" ||
            res == "HOST_NOT_FOUND" ||
            res == "INVALID_COMMAND") {
            continue;
        }

        auto nodeKeys = parseDumpKeys(res);

        for (auto &p : nodeKeys) {
            allKeys[p.first] = p.second;
        }
    }

    return allKeys;
}

int rebalanceCluster(HashRing &ring, unordered_map<string, string> allKeys) {
    logEvent("REBALANCE_STARTED", "keys=" + to_string(allKeys.size()));

    int moved = 0;

    for (auto &entry : allKeys) {
        string key = entry.first;
        string value = entry.second;

        vector<Node> targets = ring.getOriginalNodes(key, REPLICATION_FACTOR);
        set<string> desiredOwners;

        for (auto &node : targets) {
            desiredOwners.insert(node.name);

            if (!alive[node.name]) continue;

            // Basic rebalancing implementation
            // TODO: preserve remaining TTL during migration
            string res = sendToNode(node, "SET " + key + " " + value + " 0");

            if (res == "OK") {
                moved++;
                logEvent("KEY_MOVED", key + " -> " + node.name);
            }
        }

        for (auto &node : allNodes) {
            if (!alive[node.name]) continue;
            if (desiredOwners.count(node.name)) continue;

            sendToNode(node, "DEL " + key);
        }
    }

    logEvent("REBALANCE_COMPLETED", "moved=" + to_string(moved));

    return moved;
}

bool isNodeRegistered(string nodeName) {
    for (const auto &node : allNodes) {
        if (node.name == nodeName) return true;
    }
    return false;
}

bool isSuccessfulProbe(string response) {
    return response != "NODE_DOWN" &&
           response != "NO_RESPONSE" &&
           response != "SOCKET_ERROR" &&
           response != "HOST_NOT_FOUND";
}

string addNodeCommand(HashRing &ring, string command) {
    stringstream ss(command);
    string type, name, host;
    int port = 0;

    ss >> type >> name >> host >> port;

    if (name.empty() || host.empty() || port <= 0 || port > 65535) {
        return "INVALID_ADD_NODE";
    }

    if (isNodeRegistered(name)) {
        return "DUPLICATE_NODE";
    }

    Node node = {name, host, port};

    string probe = sendToNode(node, "STATS");
    bool reachable = isSuccessfulProbe(probe);

    allNodes.push_back(node);
    ring.addNode(node);

    if (!reachable) {
        alive[name] = false;
    }

    unordered_map<string, string> snapshot = collectKeysFromNodes(allNodes);
    int moved = rebalanceCluster(ring, snapshot);

    string status = reachable ? "UP" : "DOWN";

    logEvent("NODE_ADDED", name + " host=" + host + " port=" + to_string(port) + " status=" + status);

    return "NODE_ADDED " + name +
           " host=" + host +
           " port=" + to_string(port) +
           " status=" + status +
           " REBALANCE_COMPLETED moved=" + to_string(moved);
}

string removeNodeCommand(HashRing &ring, string command) {
    stringstream ss(command);
    string type, name;

    ss >> type >> name;

    if (name.empty()) {
        return "INVALID_REMOVE_NODE";
    }

    if (!isNodeRegistered(name)) {
        return "NODE_NOT_FOUND";
    }

    unordered_map<string, string> snapshot = collectKeysFromNodes(allNodes);

    ring.removeNode(name);

    allNodes.erase(
        remove_if(allNodes.begin(), allNodes.end(), [&](const Node &node) {
            return node.name == name;
        }),
        allNodes.end()
    );

    int moved = rebalanceCluster(ring, snapshot);

    logEvent("NODE_REMOVED", name);

    return "NODE_REMOVED " + name +
           " REBALANCE_COMPLETED moved=" + to_string(moved);
}

string handleCommand(HashRing &ring, string command) {
    string type = getType(command);

    if (type == "CLUSTER_STATS") return clusterStats();
    if (type == "CLUSTER_TOP_KEYS") return clusterTopKeys();
    if (type == "CLUSTER_CLEAR") return clusterClear();
    if (type == "NODES") return nodesStatus();

    if (type == "KILL") {
        string nodeName;
        stringstream ss(command);
        ss >> type >> nodeName;

        if (!alive.count(nodeName)) return "NODE_NOT_FOUND";

        alive[nodeName] = false;
        return nodeName + " DOWN";
    }

    if (type == "RECOVER") {
        string nodeName;
        stringstream ss(command);
        ss >> type >> nodeName;

        if (!alive.count(nodeName)) return "NODE_NOT_FOUND";

        alive[nodeName] = true;
        return nodeName + " UP";
    }

    if (type == "ADD_NODE") return addNodeCommand(ring, command);
    if (type == "REMOVE_NODE") return removeNodeCommand(ring, command);

    if (type == "ROUTE") {
        string key = getKey(command);

        auto nodes = ring.getOriginalNodes(key, REPLICATION_FACTOR);

        if ((int)nodes.size() < REPLICATION_FACTOR) {
            return "NO_ENOUGH_NODES_IN_RING";
        }

        string ans = "{";
        ans += "\"primary\":\"" + nodes[0].name + "\",";
        ans += "\"replica\":\"" + nodes[1].name + "\"";
        ans += "}";

        return ans;
    }

    if (type != "SET" && type != "GET" && type != "DEL") {
        return "INVALID_COMMAND";
    }

    string key = getKey(command);
    vector<Node> originalTargets = ring.getOriginalNodes(key, REPLICATION_FACTOR);

    if (originalTargets.empty()) return "NO_NODES_IN_RING";

    string originalPrimary = originalTargets[0].name;

    if (type == "SET") {
        string ans = "{";
        int okCount = 0;

        for (int i = 0; i < (int)originalTargets.size(); i++) {
            Node node = originalTargets[i];

            ans += "\"" + node.name + "\":\"";

            if (!alive[node.name]) {
                ans += "DOWN";
            } else {
                string res = sendToNode(node, command);
                ans += res;

                if (res == "OK") {
                    okCount++;
                }
            }

            ans += "\"";

            if (i + 1 < (int)originalTargets.size()) ans += ",";
        }

        if (!originalTargets.empty()) ans += ",";
        ans += "\"writeQuorum\":\"";

        if (okCount >= WRITE_QUORUM) {
            ans += "WRITE_QUORUM_OK ";
        } else {
            ans += "WRITE_QUORUM_FAILED ";
        }

        ans += to_string(okCount) + "/" + to_string(WRITE_QUORUM) + "\"";
        ans += "}";

        return ans;
    }

    if (type == "GET") {
        bool primaryUnavailable = !alive[originalPrimary];

        int readCount = 0;

        for (auto &node : originalTargets) {
            if (!alive[node.name]) continue;

            string res = sendToNode(node, command);

            if (res == "NODE_DOWN" || res == "NO_RESPONSE") {
                if (node.name == originalPrimary) {
                    primaryUnavailable = true;
                }
                continue;
            }

            if (res == "NOT_FOUND") continue;

            readCount++;

            if (readCount >= READ_QUORUM) {
                string source;

                if (node.name == originalPrimary) {
                    source = "PRIMARY";
                } else {
                    source = primaryUnavailable ? "REPLICA_FAILOVER" : "REPLICA";
                }

                return "{\"value\":\"" + res +
                       "\",\"servedBy\":\"" + node.name +
                       "\",\"originalPrimary\":\"" + originalPrimary +
                       "\",\"source\":\"" + source +
                       "\",\"readQuorum\":\"READ_QUORUM_OK " +
                       to_string(readCount) + "/" + to_string(READ_QUORUM) + "\"}";
            }
        }

        return "{\"value\":\"NOT_FOUND\",\"servedBy\":\"NONE\",\"originalPrimary\":\"" +
               originalPrimary + "\",\"source\":\"MISS\",\"readQuorum\":\"READ_QUORUM_FAILED 0/" +
               to_string(READ_QUORUM) + "\"}";
    }

    if (type == "DEL") {
        string ans = "{";
        int okCount = 0;

        for (int i = 0; i < (int)originalTargets.size(); i++) {
            Node node = originalTargets[i];

            ans += "\"" + node.name + "\":\"";

            if (!alive[node.name]) {
                ans += "DOWN";
            } else {
                string res = sendToNode(node, command);
                ans += res;

                if (res == "DELETED" || res == "NOT_FOUND") {
                    okCount++;
                }
            }

            ans += "\"";

            if (i + 1 < (int)originalTargets.size()) ans += ",";
        }

        if (!originalTargets.empty()) ans += ",";
        ans += "\"writeQuorum\":\"";

        if (okCount >= WRITE_QUORUM) {
            ans += "WRITE_QUORUM_OK ";
        } else {
            ans += "WRITE_QUORUM_FAILED ";
        }

        ans += to_string(okCount) + "/" + to_string(WRITE_QUORUM) + "\"";
        ans += "}";

        return ans;
    }

    return "INVALID_COMMAND";
}

int main() {
    HashRing ring(100);

    for (auto &node : allNodes) {
        ring.addNode(node);
    }

    int serverSocket = socket(AF_INET, SOCK_STREAM, 0);

    int opt = 1;
    setsockopt(serverSocket, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt));

    sockaddr_in addr{};
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = INADDR_ANY;
    addr.sin_port = htons(7000);

    bind(serverSocket, (sockaddr*)&addr, sizeof(addr));
    listen(serverSocket, 20);

    cout << "Coordinator Server listening on port 7000...\n";

    while (true) {
        int clientSocket = accept(serverSocket, nullptr, nullptr);

        if (clientSocket < 0) continue;

        char buffer[4096];
        int bytes = recv(clientSocket, buffer, sizeof(buffer) - 1, 0);

        if (bytes > 0) {
            buffer[bytes] = '\0';

            string command(buffer);
            string response = handleCommand(ring, command);

            send(clientSocket, response.c_str(), response.size(), 0);
        }

        close(clientSocket);
    }

    close(serverSocket);

    return 0;
}