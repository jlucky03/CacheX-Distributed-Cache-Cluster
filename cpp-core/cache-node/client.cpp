#include <iostream>
#include <winsock2.h>
#include <cstring>
using namespace std;

int main() {
    WSADATA ws;
    WSAStartup(MAKEWORD(2,2), &ws);

    SOCKET sock = socket(AF_INET, SOCK_STREAM, 0);

    sockaddr_in server;
    server.sin_family = AF_INET;
    server.sin_port = htons(5001);
    server.sin_addr.s_addr = inet_addr("127.0.0.1");

    connect(sock, (sockaddr*)&server, sizeof(server));

    cout << "Connected to cache server\n";

    string msg;
    char buffer[1024];

    while (true) {
        cout << "> ";
        getline(cin, msg);

        if (msg == "EXIT") break;

        send(sock, msg.c_str(), msg.size(), 0);

        int bytes = recv(sock, buffer, sizeof(buffer)-1, 0);
        buffer[bytes] = '\0';

        cout << "Server: " << buffer << '\n';
    }

    closesocket(sock);
    WSACleanup();
}